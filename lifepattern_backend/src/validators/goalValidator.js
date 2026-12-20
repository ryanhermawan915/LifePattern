import { body, param } from 'express-validator';

// Validasi pembuatan target
export const createGoalValidator = [
  body().custom((value) => {
    if (
      value === null ||
      typeof value !== 'object' ||
      Array.isArray(value)
    ) {
      throw new Error('Body request harus berupa objek JSON.');
    }

    const allowedFields = [
      'category_id',
      'target_minutes',
      'target_type',
      'period',
      'start_date',
      'end_date',
    ];

    const hasUnknownField = Object.keys(value).some(
      (field) => !allowedFields.includes(field)
    );

    if (hasUnknownField) {
      throw new Error('Terdapat field yang tidak diizinkan.');
    }

    return true;
  }),

  body('category_id')
    .notEmpty()
    .withMessage('Kategori wajib dipilih.')
    .isInt({ min: 1 })
    .withMessage('ID kategori harus berupa angka positif.'),

  body('target_minutes')
    .notEmpty()
    .withMessage('Durasi target wajib diisi.')
    .isInt({ min: 1 })
    .withMessage('Durasi target minimal 1 menit.'),

  body('target_type')
    .notEmpty()
    .withMessage('Jenis target wajib dipilih.')
    .isIn(['minimum', 'maximum'])
    .withMessage('Jenis target harus minimum atau maximum.'),

  body('period')
    .notEmpty()
    .withMessage('Periode target wajib dipilih.')
    .isIn(['daily', 'weekly', 'monthly'])
    .withMessage('Periode harus daily, weekly, atau monthly.'),

  body('start_date')
    .notEmpty()
    .withMessage('Tanggal mulai wajib diisi.')
    .isISO8601({ strict: true })
    .withMessage('Format tanggal mulai tidak valid.')
    .custom((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);

      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      ) {
        throw new Error('Tanggal mulai tidak valid.');
      }

      return true;
    }),

  body('end_date')
    .optional({ nullable: true })
    .isISO8601({ strict: true })
    .withMessage('Format tanggal akhir tidak valid.')
    .custom((value) => {
      if (value === null) return true;

      const date = new Date(`${value}T00:00:00.000Z`);

      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      ) {
        throw new Error('Tanggal akhir tidak valid.');
      }

      return true;
    })
    .custom((value, { req }) => {
      if (value && req.body.start_date && value < req.body.start_date) {
        throw new Error(
          'Tanggal akhir tidak boleh sebelum tanggal mulai.'
        );
      }

      return true;
    }),
];

// Validasi ID target
export const goalIdValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID target tidak valid.'),
];


const optionalDateValidation = (field, label) =>
  body(field)
    .optional({ nullable: true })
    .isISO8601({ strict: true })
    .withMessage(`Format ${label} tidak valid.`)
    .custom((value) => {
      if (value === null) return true;

      const date = new Date(`${value}T00:00:00.000Z`);

      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      ) {
        throw new Error(`${label} tidak valid.`);
      }

      return true;
    });

// Validasi pembaruan target
export const updateGoalValidator = [
  body().custom((value) => {
    if (
      value === null ||
      typeof value !== 'object' ||
      Array.isArray(value)
    ) {
      throw new Error('Body request harus berupa objek JSON.');
    }

    const allowedFields = [
      'category_id',
      'target_minutes',
      'target_type',
      'period',
      'start_date',
      'end_date',
    ];

    const hasAllowedField = allowedFields.some(
      (field) => Object.hasOwn(value, field)
    );

    if (!hasAllowedField) {
      throw new Error(
        'Minimal satu data target harus diperbarui.'
      );
    }

    const hasUnknownField = Object.keys(value).some(
      (field) => !allowedFields.includes(field)
    );

    if (hasUnknownField) {
      throw new Error('Terdapat field yang tidak diizinkan.');
    }

    return true;
  }),

  body('category_id')
    .optional({ values: 'undefined' })
    .isInt({ min: 1 })
    .withMessage('ID kategori harus berupa angka positif.'),

  body('target_minutes')
    .optional({ values: 'undefined' })
    .isInt({ min: 1 })
    .withMessage('Durasi target minimal 1 menit.'),

  body('target_type')
    .optional({ values: 'undefined' })
    .isIn(['minimum', 'maximum'])
    .withMessage('Jenis target harus minimum atau maximum.'),

  body('period')
    .optional({ values: 'undefined' })
    .isIn(['daily', 'weekly', 'monthly'])
    .withMessage('Periode harus daily, weekly, atau monthly.'),

  optionalDateValidation('start_date', 'tanggal mulai'),
  optionalDateValidation('end_date', 'tanggal akhir'),

  body().custom((value) => {
    if (
      value.start_date &&
      value.end_date &&
      value.end_date < value.start_date
    ) {
      throw new Error(
        'Tanggal akhir tidak boleh sebelum tanggal mulai.'
      );
    }

    return true;
  }),
];
