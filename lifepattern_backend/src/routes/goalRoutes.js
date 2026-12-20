
import express from 'express';

import { authenticate } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';

import {
  createGoalValidator,
  updateGoalValidator,
  goalIdValidator,
} from '../validators/goalValidator.js';

import {
  index,
  show,
  store,
  update,
  destroy,
  progress,
} from '../controllers/goalController.js';

const router = express.Router();

// Semua endpoint membutuhkan autentikasi
router.use(authenticate);

// Mengambil semua target
router.get('/', index);

// Membuat target
router.post(
  '/',
  createGoalValidator,
  validateRequest,
  store
);

router.get(
  '/:id/progress',
  goalIdValidator,
  validateRequest,
  progress
);

// Mengambil detail target
router.get(
  '/:id',
  goalIdValidator,
  validateRequest,
  show
);

// Memperbarui target
router.put(
  '/:id',
  goalIdValidator,
  updateGoalValidator,
  validateRequest,
  update
);

// Menonaktifkan target
router.delete(
  '/:id',
  goalIdValidator,
  validateRequest,
  destroy
);

export default router;
