import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import Calendar from '../components/Calendar.jsx';

const EMPTY_FORM = { fio: '', phone: '', email: '' };

// В ФИО запрещены цифры, в телефоне — буквы (максимум 11 цифр), email — только латиница.
const MAX_PHONE_DIGITS = 11;
const sanitizeFio = (v) => v.replace(/[0-9]/g, '');
const sanitizePhone = (v) => {
  const noLetters = v.replace(/[A-Za-zА-Яа-яЁё]/g, '');
  let digits = 0;
  let out = '';
  for (const ch of noLetters) {
    if (/\d/.test(ch)) {
      if (digits >= MAX_PHONE_DIGITS) continue;
      digits++;
    }
    out += ch;
  }
  return out;
};
const sanitizeEmail = (v) => v.replace(/[^A-Za-z0-9@._%+\-]/g, '');

export default function RegistrationPage() {
  const [exams, setExams] = useState(null);
  const [loadErr, setLoadErr] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [examId, setExamId] = useState('');
  const [examTypeId, setExamTypeId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState(null);

  useEffect(() => { reload(); }, []);

  function reload() {
    api.getExams().then((d) => setExams(d.exams)).catch((e) => setLoadErr(e.message));
  }

  const selectedExam = useMemo(
    () => exams ? exams.find((e) => e.id === examId) : null,
    [exams, examId],
  );

  const schedule = useMemo(() => {
    if (!selectedExam) return null;
    if (selectedExam.kind === 'general') return selectedExam.schedule;
    const t = selectedExam.types.find((t) => t.id === examTypeId);
    return t ? t.schedule : null;
  }, [selectedExam, examTypeId]);

  const dayObj = useMemo(
    () => schedule ? schedule.find((d) => d.date === date) : null,
    [schedule, date],
  );

  function pickExam(id) {
    setExamId(id);
    setExamTypeId('');
    setDate('');
    setTime('');
  }

  function pickType(id) {
    setExamTypeId(id);
    setDate('');
    setTime('');
  }

  function pickDate(iso) {
    setDate(iso);
    setTime('');
  }

  async function submit(e) {
    e.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const res = await api.register({
        fio: form.fio,
        phone: form.phone,
        email: form.email,
        examId,
        examTypeId: examTypeId || undefined,
        date,
        time,
      });
      setSuccess(res.student);
      setForm(EMPTY_FORM);
      setExamId(''); setExamTypeId(''); setDate(''); setTime('');
      reload();
    } catch (err) {
      if (err.details && Array.isArray(err.details)) setErrors(err.details);
      else if (err.message === 'slot_full') setErrors(['Этот слот только что заполнился — выберите другой']);
      else setErrors([err.message || 'Не удалось отправить заявку']);
    } finally {
      setSubmitting(false);
    }
  }

  if (loadErr) return <div className="card error">Ошибка загрузки: {loadErr}</div>;
  if (!exams) return <div className="card">Загрузка…</div>;

  if (success) {
    return (
      <div className="card success-card">
        <h2>Запись подтверждена</h2>
        <p>
          <strong>{success.fio}</strong>, вы записаны на:<br />
          <strong>{success.examLabel}</strong><br />
          {formatDate(success.date)} в {success.time}
        </p>
        <p className="muted">
          Уведомление отправлено на {success.email} и {success.phone}
          (Email, SMS, Telegram, WhatsApp).
        </p>
        <button className="btn" onClick={() => setSuccess(null)}>
          Записать ещё одного
        </button>
      </div>
    );
  }

  const formValid = form.fio.trim() && form.phone.trim() && form.email.trim();
  const canSubmit = formValid && examId && (selectedExam?.kind !== 'typed' || examTypeId) && date && time && !submitting;

  return (
    <form className="reg" onSubmit={submit}>
      <section className="card">
        <h2>Личные данные</h2>
        <div className="field">
          <label>ФИО</label>
          <input
            type="text"
            value={form.fio}
            onChange={(e) => setForm({ ...form, fio: sanitizeFio(e.target.value) })}
            placeholder="Иванов Иван Иванович"
            inputMode="text"
            required
          />
        </div>
        <div className="row">
          <div className="field">
            <label>Телефон</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: sanitizePhone(e.target.value) })}
              placeholder="+7 999 123-45-67"
              inputMode="tel"
              required
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: sanitizeEmail(e.target.value) })}
              placeholder="student@example.com"
              inputMode="email"
              required
            />
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Экзамен</h2>
        <div className="exam-list">
          {exams.map((ex) => (
            <label
              key={ex.id}
              className={`exam-option ${examId === ex.id ? 'exam-option--active' : ''}`}
            >
              <input
                type="radio"
                name="exam"
                checked={examId === ex.id}
                onChange={() => pickExam(ex.id)}
              />
              <div>
                <div className="exam-option__name">{ex.name}</div>
                <div className="exam-option__desc">{ex.description}</div>
              </div>
            </label>
          ))}
        </div>

        {selectedExam?.kind === 'typed' && (
          <div className="types">
            <div className="types__title">Тип экзамена</div>
            <div className="types__list">
              {selectedExam.types.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  className={`type-chip ${examTypeId === t.id ? 'type-chip--active' : ''}`}
                  onClick={() => pickType(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {schedule && (
        <section className="card">
          <h2>Дата</h2>
          <Calendar schedule={schedule} selectedDate={date} onPickDate={pickDate} />
          <div className="legend">
            <span className="legend__dot legend__dot--avail" /> доступно
            <span className="legend__dot legend__dot--full" /> мест нет
            <span className="legend__dot legend__dot--off" /> нет экзамена
          </div>
        </section>
      )}

      {dayObj && (
        <section className="card">
          <h2>Время — {formatDate(dayObj.date)}</h2>
          <div className="slots">
            {dayObj.slots.map((s) => (
              <button
                type="button"
                key={s.time}
                className={`slot ${time === s.time ? 'slot--active' : ''} ${!s.available ? 'slot--full' : ''}`}
                disabled={!s.available}
                onClick={() => setTime(s.time)}
              >
                <div className="slot__time">{s.time}</div>
                <div className="slot__cap">
                  {s.available
                    ? `${s.capacity - s.booked} из ${s.capacity}`
                    : 'мест нет'}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {errors.length > 0 && (
        <div className="card error">
          <ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}

      <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
        {submitting ? 'Отправка…' : 'Записаться на экзамен'}
      </button>
    </form>
  );
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  return `${d} ${months[m - 1]} ${y}`;
}
