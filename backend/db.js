import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'students.db');

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Время хранится в UTC+5.
db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    fio           TEXT NOT NULL,
    phone         TEXT NOT NULL,
    email         TEXT NOT NULL,
    exam_id       TEXT NOT NULL,
    exam_type_id  TEXT,
    exam_label    TEXT NOT NULL,
    slot_date     TEXT NOT NULL,
    slot_time     TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now', '+5 hours'))
  );

  CREATE INDEX IF NOT EXISTS idx_slot
    ON students (exam_id, exam_type_id, slot_date, slot_time);
`);

export function countBooked(examId, typeId, date, time, excludeId = null) {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS c
         FROM students
        WHERE exam_id = ?
          AND (exam_type_id IS ? OR exam_type_id = ?)
          AND slot_date = ?
          AND slot_time = ?
          AND (? IS NULL OR id != ?)`,
    )
    .get(examId, typeId ?? null, typeId ?? null, date, time, excludeId, excludeId);
  return row.c;
}

export function countAllForSlot(examId, typeId, excludeId = null) {
  const rows = db
    .prepare(
      `SELECT slot_date, slot_time, COUNT(*) AS c
         FROM students
        WHERE exam_id = ?
          AND (exam_type_id IS ? OR exam_type_id = ?)
          AND (? IS NULL OR id != ?)
        GROUP BY slot_date, slot_time`,
    )
    .all(examId, typeId ?? null, typeId ?? null, excludeId, excludeId);
  const map = {};
  for (const r of rows) map[`${r.slot_date}T${r.slot_time}`] = r.c;
  return map;
}

const insertStmt = db.prepare(
  `INSERT INTO students
     (fio, phone, email, exam_id, exam_type_id, exam_label, slot_date, slot_time, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+5 hours'))`,
);

function runInsert(s) {
  return insertStmt.run(
    s.fio, s.phone, s.email,
    s.examId, s.examTypeId ?? null, s.examLabel,
    s.date, s.time,
  ).lastInsertRowid;
}

export function insertStudent(s) {
  return runInsert(s);
}

export const bulkInsertStudents = db.transaction((payloads) => payloads.map(runInsert));

export function getStudent(id) {
  return db.prepare('SELECT * FROM students WHERE id = ?').get(id);
}

export function deleteStudent(id) {
  return db.prepare('DELETE FROM students WHERE id = ?').run(id).changes;
}

export function updateStudent(id, s) {
  const stmt = db.prepare(
    `UPDATE students
        SET fio          = ?,
            phone        = ?,
            email        = ?,
            exam_id      = ?,
            exam_type_id = ?,
            exam_label   = ?,
            slot_date    = ?,
            slot_time    = ?
      WHERE id = ?`,
  );
  return stmt.run(
    s.fio, s.phone, s.email,
    s.examId, s.examTypeId ?? null, s.examLabel,
    s.date, s.time,
    id,
  ).changes;
}

export function listStudents(query) {
  if (!query) {
    return db
      .prepare('SELECT * FROM students ORDER BY created_at DESC LIMIT 500')
      .all();
  }
  const q = `%${query.toLowerCase()}%`;
  return db
    .prepare(
      `SELECT * FROM students
        WHERE lower(fio)   LIKE ?
           OR lower(email) LIKE ?
           OR lower(phone) LIKE ?
           OR lower(exam_label) LIKE ?
        ORDER BY created_at DESC
        LIMIT 500`,
    )
    .all(q, q, q, q);
}
