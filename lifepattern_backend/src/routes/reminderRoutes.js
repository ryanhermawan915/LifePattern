import express from 'express';

import { authenticate } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';

import {
  index,
  show,
  store,
  update,
  updateStatus,
  destroy,
} from '../controllers/reminderController.js';

import {
  reminderIdValidator,
  createReminderValidator,
  updateReminderValidator,
  updateReminderStatusValidator,
} from '../validators/reminderValidator.js';

const router = express.Router();

// Semua endpoint pengingat wajib menggunakan autentikasi.
router.use(authenticate);

// GET /api/v1/reminders
router.get('/', index);

// POST /api/v1/reminders
router.post(
  '/',
  createReminderValidator,
  validateRequest,
  store
);

// PATCH /api/v1/reminders/:id/status
router.patch(
  '/:id/status',
  reminderIdValidator,
  updateReminderStatusValidator,
  validateRequest,
  updateStatus
);

// GET /api/v1/reminders/:id
router.get(
  '/:id',
  reminderIdValidator,
  validateRequest,
  show
);

// PUT /api/v1/reminders/:id
router.put(
  '/:id',
  reminderIdValidator,
  updateReminderValidator,
  validateRequest,
  update
);

// DELETE /api/v1/reminders/:id
router.delete(
  '/:id',
  reminderIdValidator,
  validateRequest,
  destroy
);

export default router;
