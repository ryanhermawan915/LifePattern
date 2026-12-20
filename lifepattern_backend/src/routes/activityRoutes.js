
import express from 'express';

import {
  store,
  index,
  start,
  stop,
  cancel,
  active,
} from '../controllers/activityController.js';

import { authenticate } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';

import {
  createActivityValidator,
  activityHistoryValidator,
  startTimerValidator,
} from '../validators/activityValidator.js';

const router = express.Router();

// Semua endpoint aktivitas wajib menggunakan autentikasi
router.use(authenticate);

// Memulai timer
router.post(
  '/timer/start',
  startTimerValidator,
  validateRequest,
  start
);

// Menyelesaikan timer
router.post(
  '/timer/stop',
  stop
);

// Membatalkan timer
router.post(
  '/timer/cancel',
  cancel
);

// Mengambil timer aktif
router.get(
  '/timer/active',
  active
);

// Membuat aktivitas manual
router.post(
  '/',
  createActivityValidator,
  validateRequest,
  store
);

// Mengambil riwayat aktivitas
router.get(
  '/',
  activityHistoryValidator,
  validateRequest,
  index
);

export default router;
