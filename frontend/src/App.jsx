import { Link, Route, Routes } from 'react-router-dom';
import RegistrationPage from './pages/RegistrationPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/" className="brand">Запись на экзамены</Link>
          <nav className="nav">
            <Link to="/">Регистрация</Link>
            <Link to="/admin">Список студентов</Link>
          </nav>
        </div>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<RegistrationPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
    </div>
  );
}
