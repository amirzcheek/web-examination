// В ФИО запрещены цифры, в телефоне — буквы (максимум 11 цифр), email — только латиница.
export const MAX_PHONE_DIGITS = 11;

export const sanitizeFio = (v) => v.replace(/[0-9]/g, '');

export const sanitizePhone = (v) => {
  const noLetters = v.replace(/[A-Za-zА-Яа-яЁё]/g, '');
  let digits = 0;
  let out = '';
  for (const ch of noLetters) {
    if (/\d/.test(ch)) {
      if (digits >= MAX_PHONE_DIGITS) continue;
      digits++;
    }
    out += ch;
  }
  return out;
};

export const sanitizeEmail = (v) => v.replace(/[^A-Za-z0-9@._%+\-]/g, '');
