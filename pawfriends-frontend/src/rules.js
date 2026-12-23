// Validation rules for every form (React Hook Form).
// The Spring Boot API checks the same rules again in dto/Forms.java,
// so wrong data is stopped in the browser AND on the server.

// name: letters of any language (D'Souza, Anne-Marie, मराठी नाव), spaces, dots, apostrophes and hyphens, 2 to 40 characters
export const NAME = {
  required: 'Please enter the name',
  pattern: { value: /^[\p{L}\p{M}][\p{L}\p{M} .'’-]{1,39}$/u, message: 'Use only letters, spaces, dots, - and \' (2 to 40)' },
  setValueAs: v => (v || '').trim(),
};

// email: something@something.domain
export const EMAIL = {
  required: 'Please enter your email',
  pattern: { value: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/, message: 'Please enter a valid email, like name@gmail.com' },
  maxLength: { value: 80, message: 'Email is too long' },
  setValueAs: v => (v || '').trim(),
};

// password: 8 to 20 characters with a capital letter, a small letter, a number and a symbol (e.g. Vineet@123)
export const PASSWORD = {
  required: 'Please enter a password',
  pattern: {
    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,20}$/,
    message: '8 to 20 characters with a capital letter, a small letter, a number and a symbol (like Vineet@123)',
  },
};

// "+91 98765 43210", "098765-43210", "91 9876543210" -> "9876543210"
// Takes out spaces, dashes, dots and brackets, then a leading +91 / 91 / 0. Anything else is left as typed
// (and then fails the 10-digit check), so a wrong number is never "repaired" into a different one.
export function cleanPhone(value) {
  let v = String(value ?? '').trim().replace(/[\s\-.()]/g, '');
  if (v.startsWith('+91')) v = v.slice(3);
  else if (/^0091\d{10}$/.test(v)) v = v.slice(4);
  else if (/^91[6-9]\d{9}$/.test(v)) v = v.slice(2);
  if (/^0[6-9]\d{9}$/.test(v)) v = v.slice(1);
  return v;
}

// Indian mobile number: 10 digits starting with 6, 7, 8 or 9. A pasted "+91 98765 43210" is fine:
// the form gets 9876543210 (setValueAs) and the box shows the tidy number when it is left (onBlur).
// Do NOT put maxLength={10} on the input: it cuts a pasted number before it can be cleaned.
export const PHONE = {
  required: 'Please enter your mobile number',
  setValueAs: cleanPhone,
  validate: v => /^[6-9][0-9]{9}$/.test(cleanPhone(v)) || 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9',
  onBlur: e => { const tidy = cleanPhone(e.target.value); if (tidy !== e.target.value) e.target.value = tidy; },
};

// the same on every mobile-number box: number keys on phones, and the browser offers the saved number
// <input className="form-control" {...PHONE_INPUT} {...register('phone', PHONE)} />
export const PHONE_INPUT = { type: 'tel', inputMode: 'numeric', autoComplete: 'tel', placeholder: '10-digit mobile number' };

// city: letters of any language (Pimpri-Chinchwad, पुणे), spaces, dots, apostrophes and hyphens, 2 to 30 characters
export const CITY = {
  required: 'Please enter the city',
  pattern: { value: /^[\p{L}\p{M}][\p{L}\p{M} .'’-]{1,29}$/u, message: 'Use only letters, spaces and - (2 to 30)' },
  setValueAs: v => (v || '').trim(),
};

// the 6-digit OTP code
export const OTP = {
  required: 'Please enter the code',
  pattern: { value: /^\d{6}$/, message: 'The code has 6 digits' },
};

// pet age like "2 years", "1 year" or "5 months"
export const AGE = {
  required: 'Please enter the age',
  pattern: { value: /^([1-9]|[1-2][0-9]) (year|years|month|months)$/, message: 'Write it like "2 years" or "5 months" (up to 29)' },
  setValueAs: v => (v || '').trim(),
};

// text with a minimum and maximum length (description, message, address ...)
export const text = (label, min, max) => ({
  required: 'Please enter the ' + label,
  minLength: { value: min, message: 'Please write at least ' + min + ' characters' },
  maxLength: { value: max, message: 'Please keep it under ' + max + ' characters' },
  validate: v => (v || '').trim().length >= min || 'Please write at least ' + min + ' characters',
});

// optional short text (breed, colour ...): only a maximum length
export const optional = max => ({
  maxLength: { value: max, message: 'Please keep it under ' + max + ' characters' },
});

// the same rule in plain JavaScript, for pages that do not use React Hook Form
export const isEmail = v => EMAIL.pattern.value.test((v || '').trim());
