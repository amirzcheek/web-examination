# Запись на экзамены

Web-приложение для записи студентов на экзамены: форма регистрации с выбором
экзамена/слота, страница администратора со списком и поиском, заглушки
рассылки уведомлений (Email / SMS / Telegram / WhatsApp) в консоль.

## Стек

- **Backend:** Node.js + Express + SQLite (`better-sqlite3`)
- **Frontend:** Vite + React + react-router-dom
- **Данные экзаменов:** захардкожены в [backend/data/exams.js](backend/data/exams.js)
- **Длительность слота:** 1.5 часа, максимум 100 человек на слот

## Структура

```
backend/      — API на Express, SQLite-база students.db создаётся автоматически
frontend/     — Vite + React приложение
```

## Запуск

Нужны Node.js 18+ и npm.

### 1. Backend

```powershell
cd backend
npm install
npm run dev
```

Сервер: `http://localhost:4000`. База `students.db` создаётся рядом при первом
запуске. Страница со списком студентов сейчас открыта — авторизация будет
подключена отдельно.

### 2. Frontend

В отдельном терминале:

```powershell
cd frontend
npm install
npm run dev
```

UI: `http://localhost:5173`. Запросы `/api/*` проксируются на backend.

## Использование

**Студент** — `http://localhost:5173/`:
1. Заполняет ФИО, телефон, email.
2. Выбирает экзамен (общий или профильный — у профильного нужно выбрать тип).
3. В календаре кликает доступную дату (зелёные — есть места, красные — заняты).
4. Выбирает время. Нажимает «Записаться».
5. После записи в консоли backend появляются 4 уведомления (Email/SMS/Telegram/WhatsApp).

**Список студентов** — `http://localhost:5173/admin`:
- Поиск по ФИО, email, телефону или названию экзамена (с дебаунсом).
- Авторизация будет подключена отдельно.

## Где что менять

| Что | Файл |
|---|---|
| Список экзаменов, типы, даты, времена | [backend/data/exams.js](backend/data/exams.js) |
| Максимум на слот / длительность | константы в [backend/data/exams.js](backend/data/exams.js) |
| Тексты уведомлений / реальная отправка | [backend/notifications.js](backend/notifications.js) |

## Подключение реальных уведомлений

В [backend/notifications.js](backend/notifications.js) функции
`sendEmail`/`sendSms`/`sendTelegram`/`sendWhatsapp` сейчас только логируют в
консоль. Заменить тело на реальные вызовы:

- **Email:** `nodemailer` + SMTP.
- **SMS / WhatsApp:** Twilio (`twilio` npm-пакет).
- **Telegram:** бот через `node-telegram-bot-api` (нужен chat_id студента).
