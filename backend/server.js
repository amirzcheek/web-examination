import express from 'express';
import cors from 'cors';

import {
  EXAMS, MAX_PER_SLOT, SLOT_DURATION_MIN,
  findExam, findType, getScheduleFor, getExamLabel,
} from './data/exams.js';
import {
  countBooked, countAllForSlot, insertStudent, listStudents,
} from './db.js';
import { notifyAll } from './notifications.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ---------- Публичные ручки ----------

app.get('/api/exams', (req, res) => {
  // Возвращаем экзамены с заполненностью каждого слота.
  const result = EXAMS.map((exam) => {
    if (exam.kind === 'general') {
      const booked = countAllForSlot(exam.id, null);
      return {
        id: exam.id,
        name: exam.name,
        description: exam.description,
        kind: exam.kind,
        slotDurationMin: SLOT_DURATION_MIN,
        maxPerSlot: MAX_PER_SLOT,
        schedule: withAvailability(exam.schedule, booked),
      };
    }
    return {
      id: exam.id,
      name: exam.name,
      description: exam.description,
      kind: exam.kind,
      slotDurationMin: SLOT_DURATION_MIN,
      maxPerSlot: MAX_PER_SLOT,
      types: exam.types.map((t) => ({
        id: t.id,
        name: t.name,
        schedule: withAvailability(t.schedule, countAllForSlot(exam.id, t.id)),
      })),
    };
  });
  res.json({ exams: result });
});

function withAvailability(schedule, booked) {
  return schedule.map(({ date, times }) => ({
    date,
    slots: times.map((time) => {
      const cnt = booked[`${date}T${time}`] || 0;
      return {
        time,
        booked: cnt,
        capacity: MAX_PER_SLOT,
        available: cnt < MAX_PER_SLOT,
      };
    }),
  }));
}

app.post('/api/register', (req, res) => {
  const { fio, phone, email, examId, examTypeId, date, time } = req.body || {};

  const errors = validate({ fio, phone, email, examId, examTypeId, date, time });
  if (errors.length) {
    return res.status(400).json({ error: 'validation', details: errors });
  }

  const schedule = getScheduleFor(examId, examTypeId);
  if (!schedule) return res.status(400).json({ error: 'unknown_exam_or_type' });

  const day = schedule.find((d) => d.date === date);
  if (!day || !day.times.includes(time)) {
    return res.status(400).json({ error: 'unknown_slot' });
  }

  const booked = countBooked(examId, examTypeId || null, date, time);
  if (booked >= MAX_PER_SLOT) {
    return res.status(409).json({ error: 'slot_full' });
  }

  const examLabel = getExamLabel(examId, examTypeId);
  const id = insertStudent({
    fio: fio.trim(),
    phone: phone.trim(),
    email: email.trim(),
    examId,
    examTypeId: examTypeId || null,
    examLabel,
    date,
    time,
  });

  const student = {
    id, fio: fio.trim(), phone: phone.trim(), email: email.trim(),
    examLabel, date, time,
  };
  notifyAll(student);

  res.json({ ok: true, student });
});

function validate(input) {
  const errors = [];
  const fio = (input.fio || '').trim();
  const phone = (input.phone || '').trim();
  const email = (input.email || '').trim();

  if (fio.length < 5 || fio.split(/\s+/).length < 2) {
    errors.push('Введите фамилию, имя и отчество');
  }
  if (/\d/.test(fio)) {
    errors.push('ФИО не должно содержать цифр');
  }
  if (!/^[+\d][\d\s\-()]{6,}$/.test(phone)) {
    errors.push('Введите корректный номер телефона');
  }
  if (/[A-Za-zА-Яа-яЁё]/.test(phone)) {
    errors.push('Телефон не должен содержать букв');
  }
  const digitCount = (phone.match(/\d/g) || []).length;
  if (digitCount > 11) {
    errors.push('Телефон не должен содержать более 11 цифр');
  }
  if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(email)) {
    errors.push('Введите корректный email (только латиница)');
  }
  if (!input.examId) errors.push('Не выбран экзамен');
  if (!input.date) errors.push('Не выбрана дата');
  if (!input.time) errors.push('Не выбрано время');

  const exam = findExam(input.examId);
  if (exam && exam.kind === 'typed' && !findType(exam, input.examTypeId)) {
    errors.push('Не выбран тип экзамена');
  }
  return errors;
}

// ---------- Список студентов ----------
// TODO: подключить отдельную авторизацию.

app.get('/api/admin/students', (req, res) => {
  const q = (req.query.q || '').toString().trim();
  res.json({ students: listStudents(q) });
});

app.listen(PORT, () => {
  console.log(`Exam backend listening on http://localhost:${PORT}`);
});
