import { body } from 'express-validator';

export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi.')
    .isLength({ max: 100 })
    .withMessage('Nama maksimal 100 karakter.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.')
    .normalizeEmail()
    .isLength({ max: 150 })
    .withMessage('Email maksimal 150 karakter.'),

  body('password')
    .isLength({ min: 8 })
    .withMessage('Password minimal 8 karakter.'),
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi.'),
];
