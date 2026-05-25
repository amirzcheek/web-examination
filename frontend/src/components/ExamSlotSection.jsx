import Calendar from './Calendar.jsx';
import { formatDate } from './SlotPicker.jsx';

// Один экзамен: выбор типа (если typed), даты и времени.
// value = { examTypeId, date, time }; onChange(newValue).
export default function ExamSlotSection({ exam, value, onChange }) {
  const { examTypeId, date, time } = value;

  const schedule = exam.kind === 'general'
    ? exam.schedule
    : exam.types.find((t) => t.id === examTypeId)?.schedule;

  const dayObj = schedule?.find((d) => d.date === date);

  const update = (patch) => onChange({ ...value, ...patch });

  return (
    <div className="exam-section">
      {exam.kind === 'typed' && (
        <div className="exam-section__row">
          <div className="exam-section__label">Тип экзамена</div>
          <div className="types__list">
            {exam.types.map((t) => (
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

      {schedule && (
        <div className="exam-section__row">
          <div className="exam-section__label">Дата</div>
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
        </div>
      )}

      {dayObj && (
        <div className="exam-section__row">
          <div className="exam-section__label">Время — {formatDate(dayObj.date)}</div>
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
        </div>
      )}
    </div>
  );
}
