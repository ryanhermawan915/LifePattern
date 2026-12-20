
import {
  createManualActivity,
  getAllActivities,
  startTimer,
  stopTimer,
  cancelTimer,
  getActiveTimer,
} from '../services/activityService.js';

// Membuat aktivitas manual
export const store = async (req, res, next) => {
  try {
    const activity = await createManualActivity(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Aktivitas berhasil dicatat.',
      data: { activity },
    });
  } catch (error) {
    next(error);
  }
};

// Menampilkan riwayat aktivitas
export const index = async (req, res, next) => {
  try {
    const result = await getAllActivities(
      req.user.id,
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Riwayat aktivitas berhasil diambil.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Memulai timer aktivitas
export const start = async (req, res, next) => {
  try {
    const activity = await startTimer(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Timer berhasil dimulai.',
      data: { activity },
    });
  } catch (error) {
    next(error);
  }
};

// Menyelesaikan timer aktivitas
export const stop = async (req, res, next) => {
  try {
    const activity = await stopTimer(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Timer berhasil diselesaikan.',
      data: { activity },
    });
  } catch (error) {
    next(error);
  }
};

// Membatalkan timer aktivitas
export const cancel = async (req, res, next) => {
  try {
    const activity = await cancelTimer(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Timer berhasil dibatalkan.',
      data: { activity },
    });
  } catch (error) {
    next(error);
  }
};

// Mengambil timer aktif
export const active = async (req, res, next) => {
  try {
    const timer = await getActiveTimer(req.user.id);

    res.status(200).json({
      success: true,
      message: timer
        ? 'Timer aktif berhasil diambil.'
        : 'Tidak ada timer yang sedang berjalan.',
      data: { timer },
    });
  } catch (error) {
    next(error);
  }
};
