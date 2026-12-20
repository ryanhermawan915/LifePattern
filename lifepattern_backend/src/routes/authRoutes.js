import express from 'express';

import {
  register,
  login,
  refresh,
  logout,
  me,
} from '../controllers/authController.js';

import {
  registerValidator,
  loginValidator,
} from '../validators/authValidator.js';

import { validateRequest } from '../middlewares/validateMiddleware.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post(
  '/register',
  registerValidator,
  validateRequest,
  register
);

router.post(
  '/login',
  loginValidator,
  validateRequest,
  login
);

router.post('/refresh', refresh);

router.post('/logout', logout);

router.get('/me', authenticate, me);

export default router;
