import { useMemo } from 'react';
import Calendar from './Calendar.jsx';

// Контролируемый компонент: выбор экзамена / типа / даты / времени.
// value = { examId, examTypeId, date, time }; onChange(newValue) при любом изменении.
export default function SlotPicker({ exams, value, onChange }) {
  const { examId, examTypeId, date, time } = value;

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === examId) || null,
    [exams, examId],
  );

  const schedule = useMemo(() => {
    if (!selectedExam) return null;
    if (selectedExam.kind === 'general') return selectedExam.schedule;
    const t = selectedExam.types.find((t) => t.id === examTypeId);
    return t ? t.schedule : null;
  }, [selectedExam, examTypeId]);

  const dayObj = useMemo(
    () => (schedule ? schedule.find((d) => d.date === date) : null),
    [schedule, date],
  );

  const update = (patch) => onChange({ ...value, ...patch });

  return (
    <>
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
                onChange={() => update({ examId: ex.id, examTypeId: '', date: '', time: '' })}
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
                  onClick={() => update({ examTypeId: t.id, date: '', time: '' })}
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
          <Calendar
            schedule={schedule}
            selectedDate={date}
            onPickDate={(iso) => update({ date: iso, time: '' })}
          />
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
                onClick={() => update({ time: s.time })}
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
    </>
  );
}

export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  return `${d} ${months[m - 1]} ${y}`;
}
