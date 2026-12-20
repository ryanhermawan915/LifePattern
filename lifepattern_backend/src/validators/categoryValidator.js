import { body, param } from 'express-validator';

export const createCategoryValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama kategori wajib diisi.')
    .isLength({ max: 100 })
    .withMessage('Nama kategori maksimal 100 karakter.'),

  body('color')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Format warna harus hexadecimal, contoh #4F7DF3.'),
];

export const updateCategoryValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID kategori tidak valid.'),

  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama kategori wajib diisi.')
    .isLength({ max: 100 })
    .withMessage('Nama kategori maksimal 100 karakter.'),

  body('color')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Format warna harus hexadecimal, contoh #4F7DF3.'),
];

export const categoryIdValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID kategori tidak valid.'),
];
