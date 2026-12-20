import { body, param } from 'express-validator';

// Validasi ID pengingat.
export const reminderIdValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID pengingat harus berupa bilangan bulat positif.')
    .toInt(),
];

// Validasi struktur body dan field yang diizinkan.
const validateReminderBody = (allowedFields) =>
  body().custom((value) => {
    if (
      value === null ||
      typeof value !== 'object' ||
      Array.isArray(value)
    ) {
      throw new Error('Body request harus berupa objek JSON.');
    }

    const hasUnknownField = Object.keys(value).some(
      (field) => !allowedFields.includes(field)
    );

    if (hasUnknownField) {
      throw new Error('Terdapat field yang tidak diizinkan.');
    }

    return true;
  });

// Validasi judul pengingat.
const validateTitle = () =>
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Judul pengingat wajib diisi.')
    .bail()
    .isLength({ max: 150 })
    .withMessage('Judul pengingat maksimal 150 karakter.');

// Validasi waktu pengingat.
const validateReminderTime = () =>
  body('reminder_time')
    .notEmpty()
    .withMessage('Waktu pengingat wajib diisi.')
    .bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .withMessage(
      'Waktu pengingat harus menggunakan format HH:mm atau HH:mm:ss.'
    );

// Validasi pembuatan pengingat.
export const createReminderValidator = [
  validateReminderBody(['title', 'reminder_time']),
  validateTitle(),
  validateReminderTime(),
];

// Validasi perubahan pengingat.
export const updateReminderValidator = [
  validateReminderBody(['title', 'reminder_time']),

  body().custom((value) => {
    if (
      !Object.hasOwn(value, 'title') &&
      !Object.hasOwn(value, 'reminder_time')
    ) {
      throw new Error(
        'Minimal satu field harus diisi untuk memperbarui pengingat.'
      );
    }

    return true;
  }),

  body('title')
    .if(body('title').exists())
    .trim()
    .notEmpty()
    .withMessage('Judul pengingat tidak boleh kosong.')
    .bail()
    .isLength({ max: 150 })
    .withMessage('Judul pengingat maksimal 150 karakter.'),

  body('reminder_time')
    .if(body('reminder_time').exists())
    .notEmpty()
    .withMessage('Waktu pengingat tidak boleh kosong.')
    .bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .withMessage(
      'Waktu pengingat harus menggunakan format HH:mm atau HH:mm:ss.'
    ),
];

// Validasi perubahan status pengingat.
export const updateReminderStatusValidator = [
  validateReminderBody(['is_active']),

  body('is_active')
    .exists()
    .withMessage('Status pengingat wajib diisi.')
    .bail()
    .isBoolean()
    .withMessage('Status pengingat harus berupa boolean.')
    .toBoolean(),
];
