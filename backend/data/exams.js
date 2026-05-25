// Фиксированные данные по экзаменам.
// Слот = 1.5 часа. Максимум 100 человек на слот.

const GENERAL_TIMES = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30'];
const TYPED_TIMES   = ['09:00', '10:30', '12:00', '14:00', '15:30'];

function buildSchedule(dates, times) {
  return dates.map((date) => ({ date, times }));
}

export const MAX_PER_SLOT = 100;
export const SLOT_DURATION_MIN = 90;

export const EXAMS = [
  {
    id: 'general',
    name: 'Общий вступительный экзамен',
    description: 'Обязательный для всех абитуриентов экзамен',
    kind: 'general',
    schedule: buildSchedule(
      [
        '2026-06-01', '2026-06-02', '2026-06-03',
        '2026-06-08', '2026-06-09', '2026-06-10',
        '2026-06-15', '2026-06-16', '2026-06-17',
        '2026-06-22', '2026-06-23', '2026-06-24',
      ],
      GENERAL_TIMES,
    ),
  },
  {
    id: 'subject',
    name: 'Профильный экзамен',
    description: 'Сначала выберите профиль экзамена',
    kind: 'typed',
    types: [
      {
        id: 'math',
        name: 'Математика',
        schedule: buildSchedule(
          ['2026-06-04', '2026-06-11', '2026-06-18', '2026-06-25'],
          TYPED_TIMES,
        ),
      },
      {
        id: 'physics',
        name: 'Физика',
        schedule: buildSchedule(
          ['2026-06-05', '2026-06-12', '2026-06-19', '2026-06-26'],
          TYPED_TIMES,
        ),
      },
      {
        id: 'informatics',
        name: 'Информатика',
        schedule: buildSchedule(
          ['2026-06-06', '2026-06-13', '2026-06-20', '2026-06-27'],
          TYPED_TIMES,
        ),
      },
      {
        id: 'english',
        name: 'Английский язык',
        schedule: buildSchedule(
          ['2026-06-07', '2026-06-14', '2026-06-21', '2026-06-28'],
          ['10:00', '11:30', '13:00', '14:30', '16:00'],
        ),
      },
    ],
  },
];

export function findExam(examId) {
  return EXAMS.find((e) => e.id === examId);
}

export function findType(exam, typeId) {
  if (!exam || exam.kind !== 'typed') return null;
  return exam.types.find((t) => t.id === typeId) || null;
}

export function getScheduleFor(examId, typeId) {
  const exam = findExam(examId);
  if (!exam) return null;
  if (exam.kind === 'general') return exam.schedule;
  const type = findType(exam, typeId);
  return type ? type.schedule : null;
}

export function getExamLabel(examId, typeId) {
  const exam = findExam(examId);
  if (!exam) return '';
  if (exam.kind === 'general') return exam.name;
  const type = findType(exam, typeId);
  return type ? `${exam.name}: ${type.name}` : exam.name;
}
