import express from 'express';

import {
  index,
  show,
  store,
  update,
  destroy,
} from '../controllers/categoryController.js';

import { authenticate } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';

import {
  createCategoryValidator,
  updateCategoryValidator,
  categoryIdValidator,
} from '../validators/categoryValidator.js';

const router = express.Router();

// Semua endpoint kategori wajib login
router.use(authenticate);

// GET semua kategori
router.get('/', index);

// POST kategori baru
router.post(
  '/',
  createCategoryValidator,
  validateRequest,
  store
);

// GET detail kategori
router.get(
  '/:id',
  categoryIdValidator,
  validateRequest,
  show
);

// PUT update kategori
router.put(
  '/:id',
  updateCategoryValidator,
  validateRequest,
  update
);

// DELETE kategori
router.delete(
  '/:id',
  categoryIdValidator,
  validateRequest,
  destroy
);

export default router;
