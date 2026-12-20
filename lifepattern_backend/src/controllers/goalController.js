import {
  getAllGoals,
  getGoalById,
  createGoal,
  updateGoal,
  deleteGoal,
  getGoalProgress,
} from '../services/goalService.js';

// GET /api/v1/goals
export const index = async (req, res, next) => {
  try {
    const goals = await getAllGoals(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Daftar target berhasil diambil.',
      data: {
        goals,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/goals/:id
export const show = async (req, res, next) => {
  try {
    const goal = await getGoalById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Detail target berhasil diambil.',
      data: {
        goal,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/goals
export const store = async (req, res, next) => {
  try {
    const goal = await createGoal(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Target berhasil dibuat.',
      data: {
        goal,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/goals/:id
export const update = async (req, res, next) => {
  try {
    const goal = await updateGoal(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Target berhasil diperbarui.',
      data: {
        goal,
      },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/v1/goals/:id
export const destroy = async (req, res, next) => {
  try {
    await deleteGoal(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Target berhasil dinonaktifkan.',
    });
  } catch (error) {
    next(error);
  }
};


// GET /api/v1/goals/:id/progress
export const progress = async (req, res, next) => {
  try {
    const result = await getGoalProgress(
      req.user.id,
      req.params.id,
      req.query.date
    );

    res.status(200).json({
      success: true,
      message: 'Progres target berhasil diambil.',
      data: {
        progress: result,
      },
    });
  } catch (error) {
    next(error);
  }
};
