import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function AdminPage() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [listErr, setListErr] = useState('');

  useEffect(() => {
    const t = setTimeout(() => fetchList(), 200); // дебаунс на ввод
    return () => clearTimeout(t);
  }, [query]);

  async function fetchList() {
    setLoading(true);
    setListErr('');
    try {
      const res = await api.listStudents(query);
      setStudents(res.students);
    } catch (err) {
      setListErr(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin">
      <div className="admin__bar">
        <input
          type="search"
          className="admin__search"
          placeholder="Поиск по ФИО, email, телефону, экзамену…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {listErr && <div className="card error">{listErr}</div>}

      <div className="card">
        <div className="admin__meta">
          {loading ? 'Загрузка…' : `Найдено: ${students.length}`}
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>ФИО</th>
                <th>Телефон</th>
                <th>Email</th>
                <th>Экзамен</th>
                <th>Дата</th>
                <th>Время</th>
                <th>Зарегистрирован</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.fio}</td>
                  <td>{s.phone}</td>
                  <td>{s.email}</td>
                  <td>{s.exam_label}</td>
                  <td>{s.slot_date}</td>
                  <td>{s.slot_time}</td>
                  <td>{s.created_at}</td>
                </tr>
              ))}
              {!loading && students.length === 0 && (
                <tr><td colSpan={8} className="empty">Нет записей</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
