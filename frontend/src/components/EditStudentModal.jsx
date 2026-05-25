import { useEffect, useState } from 'react';
import { api } from '../api.js';
import SlotPicker from './SlotPicker.jsx';
import { sanitizeFio, sanitizePhone, sanitizeEmail } from '../utils/sanitize.js';

export default function EditStudentModal({ student, onClose, onSaved }) {
  const [exams, setExams] = useState(null);
  const [loadErr, setLoadErr] = useState('');

  const [form, setForm] = useState({
    fio: student.fio,
    phone: student.phone,
    email: student.email,
  });
  const [slot, setSlot] = useState({
    examId: student.exam_id,
    examTypeId: student.exam_type_id || '',
    date: student.slot_date,
    time: student.slot_time,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    // Загружаем экзамены с учётом, что текущий слот студента не блокирует сам себя.
    api.getExams(student.id)
      .then((d) => setExams(d.exams))
      .catch((e) => setLoadErr(e.message));
  }, [student.id]);

  async function submit(e) {
    e.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const res = await api.updateStudent(student.id, {
        fio: form.fio,
        phone: form.phone,
        email: form.email,
        examId: slot.examId,
        examTypeId: slot.examTypeId || undefined,
        date: slot.date,
        time: slot.time,
      });
      onSaved(res.student);
    } catch (err) {
      if (err.details && Array.isArray(err.details)) setErrors(err.details);
      else if (err.message === 'slot_full') setErrors(['В новом слоте нет мест']);
      else setErrors([err.message || 'Не удалось сохранить']);
    } finally {
      setSubmitting(false);
    }
  }

  const exam = exams ? exams.find((e) => e.id === slot.examId) : null;
  const formValid = form.fio.trim() && form.phone.trim() && form.email.trim();
  const canSubmit = formValid && slot.examId
    && (exam?.kind !== 'typed' || slot.examTypeId)
    && slot.date && slot.time && !submitting;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2>Редактирование записи #{student.id}</h2>
          <button type="button" className="modal__close" onClick={onClose}>×</button>
        </div>

        <form className="modal__body" onSubmit={submit}>
          {loadErr && <div className="card error">Ошибка загрузки: {loadErr}</div>}
          {!exams && !loadErr && <div className="card">Загрузка…</div>}

          <section className="card">
            <h2>Личные данные</h2>
            <div className="field">
              <label>ФИО</label>
              <input
                type="text"
                value={form.fio}
                onChange={(e) => setForm({ ...form, fio: sanitizeFio(e.target.value) })}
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
                  inputMode="email"
                  required
                />
              </div>
            </div>
          </section>

          {exams && <SlotPicker exams={exams} value={slot} onChange={setSlot} />}

          {errors.length > 0 && (
            <div className="card error">
              <ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          )}

          <div className="modal__actions">
            <button type="button" className="btn" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
              {submitting ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
