import { useMemo } from 'react';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

function isoDate(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function Calendar({ schedule, selectedDate, onPickDate }) {
  const dayMap = useMemo(() => {
    const m = new Map();
    for (const d of schedule) {
      const anyAvail = d.slots.some((s) => s.available);
      m.set(d.date, { day: d, hasAvailable: anyAvail });
    }
    return m;
  }, [schedule]);

  const months = useMemo(() => {
    const set = new Set();
    for (const d of schedule) {
      const [y, m] = d.date.split('-').map(Number);
      set.add(`${y}-${m - 1}`);
    }
    return [...set]
      .map((s) => s.split('-').map(Number))
      .sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  }, [schedule]);

  if (!months.length) {
    return <div className="calendar-empty">Нет доступных дат</div>;
  }

  return (
    <div className="calendar">
      {months.map(([year, month]) => (
        <MonthGrid
          key={`${year}-${month}`}
          year={year}
          month={month}
          dayMap={dayMap}
          selectedDate={selectedDate}
          onPickDate={onPickDate}
        />
      ))}
    </div>
  );
}

function MonthGrid({ year, month, dayMap, selectedDate, onPickDate }) {
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Пн=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="calendar__month">
      <div className="calendar__title">{MONTHS[month]} {year}</div>
      <div className="calendar__grid">
        {WEEKDAYS.map((w) => (
          <div key={w} className="calendar__dow">{w}</div>
        ))}
        {cells.map((day, idx) => {
          if (!day) return <div key={idx} className="calendar__cell calendar__cell--empty" />;
          const iso = isoDate(year, month, day);
          const entry = dayMap.get(iso);
          const isExam = !!entry;
          const isAvail = entry && entry.hasAvailable;
          const isSelected = selectedDate === iso;
          const className = [
            'calendar__cell',
            isExam ? 'calendar__cell--exam' : 'calendar__cell--off',
            isExam && !isAvail ? 'calendar__cell--full' : '',
            isSelected ? 'calendar__cell--selected' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              type="button"
              key={idx}
              className={className}
              disabled={!isExam || !isAvail}
              onClick={() => onPickDate(iso)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
