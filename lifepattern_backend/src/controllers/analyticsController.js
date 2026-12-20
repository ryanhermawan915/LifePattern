import {
  getDailyAnalytics,
  getWeeklyAnalytics,
  getMonthlyAnalytics,
  getCategoryAnalytics,

} from '../services/analyticsService.js';

// GET /api/v1/analytics/daily
export const daily = async (req, res, next) => {
  try {
    const date = req.query.date;

    const analytics = await getDailyAnalytics(
      req.user.id,
      date
    );

    res.status(200).json({
      success: true,
      message: 'Analitik harian berhasil diambil.',
      data: {
        analytics,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/analytics/weekly
export const weekly = async (req, res, next) => {
  try {
    const date = req.query.date;

    const analytics = await getWeeklyAnalytics(
      req.user.id,
      date
    );

    res.status(200).json({
      success: true,
      message: 'Analitik mingguan berhasil diambil.',
      data: {
        analytics,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/analytics/monthly
export const monthly = async (req, res, next) => {
  try {
    const date = req.query.date;

    const analytics = await getMonthlyAnalytics(
      req.user.id,
      date
    );

    res.status(200).json({
      success: true,
      message: 'Analitik bulanan berhasil diambil.',
      data: {
        analytics,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/analytics/category
export const category = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    const analytics = await getCategoryAnalytics(
      req.user.id,
      start_date,
      end_date
    );

    res.status(200).json({
      success: true,
      message: 'Analitik kategori berhasil diambil.',
      data: {
        analytics,
      },
    });
  } catch (error) {
    next(error);
  }
};