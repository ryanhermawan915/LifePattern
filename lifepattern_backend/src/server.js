import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import { testDatabaseConnection } from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import goalRoutes from './routes/goalRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';

// Load environment variables
dotenv.config();

// Initialize application
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/goals', goalRoutes);
app.use('/api/v1/reminders', reminderRoutes);


// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'LifePattern API is running!',
  });
});

// Health check endpoint
app.get('/api/v1/health', async (req, res) => {
  try {
    await testDatabaseConnection();

    res.status(200).json({
      success: true,
      message: 'LifePattern API dan database berjalan dengan baik.',
      database: 'connected',
    });
  } catch (error) {
    console.error('Health check gagal:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database tidak dapat dihubungkan.',
      database: 'disconnected',
    });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);

  // Menangani JSON request yang formatnya tidak valid.
  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    'body' in err
  ) {
    return res.status(400).json({
      success: false,
      message: 'Format JSON request tidak valid.',
    });
  }

  // Tentukan HTTP status code.
  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode <= 599
      ? err.statusCode
      : 500;

  // Tentukan pesan respons.
  const message =
    statusCode !== 500
      ? err.message
      : 'Terjadi kesalahan pada server.';

  res.status(statusCode).json({
    success: false,
    message,
  });
});

// Start server
const startServer = async () => {
  try {
    await testDatabaseConnection();

    app.listen(PORT, () => {
      console.log(
        `LifePattern API berjalan di http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error(
      'Server gagal dijalankan karena koneksi database bermasalah:',
      error.message
    );

    process.exit(1);
  }
};

startServer();
