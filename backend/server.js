import express from 'express';
import cors from 'cors';

import {
  EXAMS, MAX_PER_SLOT, SLOT_DURATION_MIN,
  findExam, findType, getScheduleFor, getExamLabel,
} from './data/exams.js';
import {
  countBooked, countAllForSlot, bulkInsertStudents, listStudents,
  getStudent, deleteStudent, updateStudent,
} from './db.js';
import { notifyAll } from './notifications.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ---------- Публичные ручки ----------

app.get('/api/exams', (req, res) => {
  // excludeId — id студента, чьё бронирование не учитывать при подсчёте
  // (нужно при редактировании, чтобы не блокировать собственный слот).
  const excludeId = req.query.excludeId ? Number(req.query.excludeId) : null;
  const result = EXAMS.map((exam) => {
    if (exam.kind === 'general') {
      const booked = countAllForSlot(exam.id, null, excludeId);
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
        schedule: withAvailability(t.schedule, countAllForSlot(exam.id, t.id, excludeId)),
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

function validatePersonal({ fio, phone, email }) {
  const errors = [];
  fio = (fio || '').trim();
  phone = (phone || '').trim();
  email = (email || '').trim();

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
  if ((phone.match(/\d/g) || []).length > 11) {
    errors.push('Телефон не должен содержать более 11 цифр');
  }
  if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(email)) {
    errors.push('Введите корректный email (только латиница)');
  }
  return errors;
}

function validateSlot({ examId, examTypeId, date, time }, excludeId = null) {
  const errors = [];
  const exam = findExam(examId);
  if (!exam) return { errors: ['Не выбран экзамен'], status: 400 };
  if (exam.kind === 'typed' && !findType(exam, examTypeId)) {
    return { errors: ['Не выбран тип экзамена'], status: 400 };
  }
  if (!date) errors.push('Не выбрана дата');
  if (!time) errors.push('Не выбрано время');
  if (errors.length) return { errors, status: 400 };

  const schedule = getScheduleFor(examId, examTypeId);
  const day = schedule && schedule.find((d) => d.date === date);
  if (!day || !day.times.includes(time)) {
    return { errors: ['Указан несуществующий слот'], status: 400 };
  }

  const booked = countBooked(examId, examTypeId || null, date, time, excludeId);
  if (booked >= MAX_PER_SLOT) {
    return { errors: [`Слот ${date} ${time} переполнен`], status: 409, code: 'slot_full' };
  }
  return { errors: [], status: 200 };
}

function buildPayload(personal, slot) {
  return {
    fio: personal.fio.trim(),
    phone: personal.phone.trim(),
    email: personal.email.trim(),
    examId: slot.examId,
    examTypeId: slot.examTypeId || null,
    examLabel: getExamLabel(slot.examId, slot.examTypeId),
    date: slot.date,
    time: slot.time,
  };
}

app.post('/api/register', (req, res) => {
  const { fio, phone, email, registrations } = req.body || {};

  if (!Array.isArray(registrations) || registrations.length === 0) {
    return res.status(400).json({ error: 'validation', details: ['Не выбран ни один экзамен'] });
  }
  if (registrations.length > 10) {
    return res.status(400).json({ error: 'too_many' });
  }

  const personalErrors = validatePersonal({ fio, phone, email });
  if (personalErrors.length) {
    return res.status(400).json({ error: 'validation', details: personalErrors });
  }

  const allErrors = [];
  for (const r of registrations) {
    const v = validateSlot(r);
    if (v.errors.length) {
      const label = getExamLabel(r.examId, r.examTypeId) || '(экзамен не выбран)';
      v.errors.forEach((e) => allErrors.push(`${label}: ${e}`));
      if (v.code === 'slot_full') {
        return res.status(409).json({ error: 'slot_full', details: allErrors });
      }
    }
  }
  if (allErrors.length) {
    return res.status(400).json({ error: 'validation', details: allErrors });
  }

  const payloads = registrations.map((r) => buildPayload({ fio, phone, email }, r));
  const ids = bulkInsertStudents(payloads);
  const students = payloads.map((p, i) => ({ id: ids[i], ...p }));
  students.forEach((s) => notifyAll(s));
  res.json({ ok: true, students });
});

// ---------- Список студентов ----------
// TODO: подключить отдельную авторизацию.

app.get('/api/admin/students', (req, res) => {
  const q = (req.query.q || '').toString().trim();
  res.json({ students: listStudents(q) });
});

app.delete('/api/admin/students/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'bad_id' });
  }
  const changes = deleteStudent(id);
  if (!changes) return res.status(404).json({ error: 'not_found' });
  res.json({ ok: true });
});

app.put('/api/admin/students/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'bad_id' });
  }
  const existing = getStudent(id);
  if (!existing) return res.status(404).json({ error: 'not_found' });

  const { fio, phone, email, examId, examTypeId, date, time } = req.body || {};

  const personalErrors = validatePersonal({ fio, phone, email });
  if (personalErrors.length) {
    return res.status(400).json({ error: 'validation', details: personalErrors });
  }
  const slot = validateSlot({ examId, examTypeId, date, time }, id);
  if (slot.errors.length) {
    return res.status(slot.status).json({
      error: slot.code || 'validation',
      details: slot.errors,
    });
  }

  const payload = buildPayload({ fio, phone, email }, { examId, examTypeId, date, time });
  const changes = updateStudent(id, payload);
  if (!changes) return res.status(404).json({ error: 'not_found' });

  const updated = { id, ...payload };
  const slotChanged =
    existing.exam_id !== payload.examId ||
    (existing.exam_type_id || null) !== payload.examTypeId ||
    existing.slot_date !== payload.date ||
    existing.slot_time !== payload.time;
  if (slotChanged) notifyAll(updated);

  res.json({ ok: true, student: updated });
});

app.listen(PORT, () => {
  console.log(`Exam backend listening on http://localhost:${PORT}`);
});
