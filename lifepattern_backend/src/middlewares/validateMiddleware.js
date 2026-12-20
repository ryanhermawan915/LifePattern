import { validationResult } from 'express-validator';

export const validateRequest = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validasi gagal.',
      errors: result.array(),
    });
  }

  next();
};
