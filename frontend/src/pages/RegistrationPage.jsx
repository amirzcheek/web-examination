import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ExamSlotSection from '../components/ExamSlotSection.jsx';
import { formatDate } from '../components/SlotPicker.jsx';
import { sanitizeFio, sanitizePhone, sanitizeEmail } from '../utils/sanitize.js';

const EMPTY_FORM = { fio: '', phone: '', email: '' };
const EMPTY_DRAFT = { examTypeId: '', date: '', time: '' };

export default function RegistrationPage() {
  const [exams, setExams] = useState(null);
  const [loadErr, setLoadErr] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  // Состояние выбора по каждому экзамену сохраняется независимо,
  // в т.ч. для непомеченных — чтобы не терялось при снятии/постановке галочки.
  const [drafts, setDrafts] = useState({});
  const [checked, setChecked] = useState(() => new Set());

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState(null);

  useEffect(() => { reload(); }, []);

  function reload() {
    api.getExams().then((d) => setExams(d.exams)).catch((e) => setLoadErr(e.message));
  }

  function toggleExam(examId) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(examId)) next.delete(examId);
      else next.add(examId);
      return next;
    });
    setDrafts((prev) => (prev[examId] ? prev : { ...prev, [examId]: { ...EMPTY_DRAFT } }));
  }

  function updateDraft(examId, value) {
    setDrafts((prev) => ({ ...prev, [examId]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const registrations = [...checked].map((examId) => {
        const d = drafts[examId] || EMPTY_DRAFT;
        return {
          examId,
          examTypeId: d.examTypeId || undefined,
          date: d.date,
          time: d.time,
        };
      });
      const res = await api.register({
        fio: form.fio,
        phone: form.phone,
        email: form.email,
        registrations,
      });
      setSuccess(res.students);
      setForm(EMPTY_FORM);
      setDrafts({});
      setChecked(new Set());
      reload();
    } catch (err) {
      if (err.details && Array.isArray(err.details)) setErrors(err.details);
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
          <strong>{success[0].fio}</strong> записан(а) на:
        </p>
        <ul className="success-list">
          {success.map((s) => (
            <li key={s.id}>
              <strong>{s.examLabel}</strong> — {formatDate(s.date)} в {s.time}
            </li>
          ))}
        </ul>
        <p className="muted">
          Уведомления отправлены на {success[0].email} и {success[0].phone}
          (Email, SMS, Telegram, WhatsApp).
        </p>
        <button className="btn" onClick={() => setSuccess(null)}>
          Записать ещё одного студента
        </button>
      </div>
    );
  }

  const formValid = form.fio.trim() && form.phone.trim() && form.email.trim();
  const examsValid = checked.size > 0 && [...checked].every((examId) => {
    const exam = exams.find((e) => e.id === examId);
    const d = drafts[examId];
    if (!exam || !d) return false;
    if (exam.kind === 'typed' && !d.examTypeId) return false;
    return Boolean(d.date && d.time);
  });
  const canSubmit = formValid && examsValid && !submitting;

  return (
    <form className="reg" onSubmit={submit}>
      <section className="card">
        <h2>Данные студента</h2>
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
        <h2>Экзамены</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Отметьте все экзамены, на которые нужно записать студента
        </p>
        <div className="exam-list">
          {exams.map((ex) => {
            const isChecked = checked.has(ex.id);
            return (
              <div
                key={ex.id}
                className={`exam-option ${isChecked ? 'exam-option--active' : ''}`}
              >
                <label className="exam-option__head">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleExam(ex.id)}
                  />
                  <div>
                    <div className="exam-option__name">{ex.name}</div>
                    <div className="exam-option__desc">{ex.description}</div>
                  </div>
                </label>
                {isChecked && (
                  <ExamSlotSection
                    exam={ex}
                    value={drafts[ex.id] || EMPTY_DRAFT}
                    onChange={(v) => updateDraft(ex.id, v)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {errors.length > 0 && (
        <div className="card error">
          <ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}

      <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
        {submitting
          ? 'Отправка…'
          : checked.size > 1
            ? `Записать на ${checked.size} экзамена`
            : 'Записать на экзамен'}
      </button>
    </form>
  );
}
