import {
  getAllReminders,
  getReminderById,
  createReminder,
  updateReminder,
  updateReminderStatus,
  deleteReminder,
} from '../services/reminderService.js';

// GET /api/v1/reminders
export const index = async (req, res, next) => {
  try {
    const reminders = await getAllReminders(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Daftar pengingat berhasil diambil.',
      data: {
        reminders,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/reminders/:id
export const show = async (req, res, next) => {
  try {
    const reminder = await getReminderById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Detail pengingat berhasil diambil.',
      data: {
        reminder,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/reminders
export const store = async (req, res, next) => {
  try {
    const reminder = await createReminder(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Pengingat berhasil dibuat.',
      data: {
        reminder,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/reminders/:id
export const update = async (req, res, next) => {
  try {
    const reminder = await updateReminder(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Pengingat berhasil diperbarui.',
      data: {
        reminder,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/reminders/:id/status
export const updateStatus = async (req, res, next) => {
  try {
    const reminder = await updateReminderStatus(
      req.user.id,
      req.params.id,
      req.body.is_active
    );

    res.status(200).json({
      success: true,
      message: 'Status pengingat berhasil diperbarui.',
      data: {
        reminder,
      },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/v1/reminders/:id
export const destroy = async (req, res, next) => {
  try {
    await deleteReminder(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Pengingat berhasil dihapus.',
    });
  } catch (error) {
    next(error);
  }
};
