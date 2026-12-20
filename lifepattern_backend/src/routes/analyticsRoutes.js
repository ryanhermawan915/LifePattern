import express from 'express';

import {
  daily,
  weekly,
  monthly,
  category,
} from '../controllers/analyticsController.js';

import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Semua endpoint analytics wajib menggunakan autentikasi.
router.use(authenticate);

// Daily Analytics
router.get('/daily', daily);

// Weekly Analytics
router.get('/weekly', weekly);

// Monthly Analytics
router.get('/monthly', monthly);

// Category Analytics
router.get('/category', category);

export default router;
