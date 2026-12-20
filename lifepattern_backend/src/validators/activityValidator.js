import { body, param, query } from 'express-validator';

// Validasi format waktu ISO 8601 yang wajib menyertakan zona waktu
const validateDateTime = (fieldName, label) =>
  body(fieldName)
    .notEmpty()
    .withMessage(`${label} wajib diisi.`)
    .bail()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage(`${label} harus menggunakan format tanggal dan waktu ISO 8601.`)
    .bail()
    .custom((value) => {
      const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);

      if (!hasTimezone) {
        throw new Error(`${label} wajib menyertakan zona waktu.`);
      }

      return true;
    });

// Validasi pembuatan aktivitas manual
export const createActivityValidator = [
  body('category_id')
    .notEmpty()
    .withMessage('Kategori wajib dipilih.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('ID kategori tidak valid.'),

  body('activity_name')
    .trim()
    .notEmpty()
    .withMessage('Nama aktivitas wajib diisi.')
    .isLength({ max: 150 })
    .withMessage('Nama aktivitas maksimal 150 karakter.'),

  validateDateTime('start_time', 'Waktu mulai'),
  validateDateTime('end_time', 'Waktu selesai'),

  body('notes')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Catatan harus berupa teks.'),
];

// Validasi ID aktivitas
export const activityIdValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID aktivitas tidak valid.'),
];

// Validasi query untuk riwayat aktivitas
export const activityHistoryValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Nomor halaman minimal 1.'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit harus antara 1 sampai 100.'),

  query('category_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('ID kategori tidak valid.'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Pencarian maksimal 150 karakter.'),

  
  query('start_date')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Format start_date harus YYYY-MM-DD.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Tanggal start_date tidak valid.'),

  query('end_date')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Format end_date harus YYYY-MM-DD.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Tanggal end_date tidak valid.')
    .bail()
    .custom((value, { req }) => {
      if (req.query.start_date && value < req.query.start_date) {
        throw new Error(
          'end_date tidak boleh lebih awal daripada start_date.'
        );
      }

      return true;
    }),
];


// Validasi memulai timer aktivitas
export const startTimerValidator = [
  body('category_id')
    .notEmpty()
    .withMessage('Kategori wajib dipilih.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('ID kategori tidak valid.'),

  body('activity_name')
    .trim()
    .notEmpty()
    .withMessage('Nama aktivitas wajib diisi.')
    .bail()
    .isLength({ max: 150 })
    .withMessage('Nama aktivitas maksimal 150 karakter.'),

  body('notes')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Catatan harus berupa teks.')
    .bail()
    .isLength({ max: 5000 })
    .withMessage('Catatan maksimal 5000 karakter.'),
];
