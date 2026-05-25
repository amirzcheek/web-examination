// Заглушки уведомлений. Логируют в консоль вместо реальной отправки.
// Чтобы подключить реальные каналы: SMTP (nodemailer), Twilio (SMS/WhatsApp),
// Telegram Bot API — заменить тело соответствующей функции.

function nowUtcPlus5() {
  const d = new Date(Date.now() + 5 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 19).replace('T', ' ') + ' (UTC+5)';
}

function header(channel) {
  return `\n[${nowUtcPlus5()}] [${channel}]`;
}

function buildMessage(student) {
  return `Здравствуйте, ${student.fio}!\n` +
    `Вы записаны на экзамен: ${student.examLabel}\n` +
    `Дата: ${student.date}\n` +
    `Время: ${student.time}\n` +
    `Пожалуйста, прибудьте за 15 минут до начала.`;
}

export function sendEmail(student) {
  console.log(`${header('EMAIL')} to=${student.email}`);
  console.log(buildMessage(student));
}

export function sendSms(student) {
  console.log(`${header('SMS')} to=${student.phone}`);
  console.log(buildMessage(student));
}

export function sendTelegram(student) {
  console.log(`${header('TELEGRAM')} to=${student.phone}`);
  console.log(buildMessage(student));
}

export function sendWhatsapp(student) {
  console.log(`${header('WHATSAPP')} to=${student.phone}`);
  console.log(buildMessage(student));
}

export function notifyAll(student) {
  sendEmail(student);
  sendSms(student);
  sendTelegram(student);
  sendWhatsapp(student);
}
