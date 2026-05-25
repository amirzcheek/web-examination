const BASE = '/api';

async function request(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.details = data.details;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getExams: () => request('/exams'),
  register: (payload) => request('/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  listStudents: (q = '') => request(
    `/admin/students${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  ),
};
