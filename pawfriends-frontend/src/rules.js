// Validation rules for every form (React Hook Form).
// The Spring Boot API checks the same rules again in dto/Forms.java,
// so wrong data is stopped in the browser AND on the server.

// name: letters, spaces and dots, 2 to 40 characters (e.g. "Vineet Girase")
export const NAME = {
  required: 'Please enter the name',
  pattern: { value: /^[A-Za-z][A-Za-z .]{1,39}$/, message: 'Use only letters and spaces (2 to 40)' },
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

// Indian mobile number: 10 digits starting with 6, 7, 8 or 9
export const PHONE = {
  required: 'Please enter your mobile number',
  pattern: { value: /^[6-9][0-9]{9}$/, message: 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9' },
};

// city: letters and spaces, 2 to 30 characters
export const CITY = {
  required: 'Please enter the city',
  pattern: { value: /^[A-Za-z][A-Za-z ]{1,29}$/, message: 'Use only letters (2 to 30)' },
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
