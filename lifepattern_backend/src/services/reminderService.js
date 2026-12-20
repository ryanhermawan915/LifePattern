import db from '../config/database.js';

// Mengambil semua pengingat milik pengguna.
export const getAllReminders = async (userId) => {
  const [reminders] = await db.execute(
    `SELECT
       id,
       title,
       reminder_time,
       is_active,
       created_at,
       updated_at
     FROM reminders
     WHERE user_id = ?
     ORDER BY reminder_time ASC`,
    [userId]
  );

  return reminders;
};

// Mengambil detail pengingat berdasarkan ID.
export const getReminderById = async (userId, reminderId) => {
  const [reminders] = await db.execute(
    `SELECT
       id,
       title,
       reminder_time,
       is_active,
       created_at,
       updated_at
     FROM reminders
     WHERE id = ?
       AND user_id = ?
     LIMIT 1`,
    [reminderId, userId]
  );

  if (reminders.length === 0) {
    const error = new Error('Pengingat tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }

  return reminders[0];
};

// Membuat pengingat baru.
export const createReminder = async (userId, data) => {
  const [result] = await db.execute(
    `INSERT INTO reminders (
       user_id,
       title,
       reminder_time,
       is_active
     )
     VALUES (?, ?, ?, 1)`,
    [
      userId,
      data.title,
      data.reminder_time,
    ]
  );

  return await getReminderById(userId, result.insertId);
};

// Memperbarui pengingat.
export const updateReminder = async (
  userId,
  reminderId,
  data
) => {
  // Pastikan pengingat ditemukan dan milik pengguna.
  const existing = await getReminderById(
    userId,
    reminderId
  );

  // Pertahankan nilai lama jika field tidak dikirim.
  const title = data.title ?? existing.title;

  const reminderTime = Object.hasOwn(data, 'reminder_time')
    ? data.reminder_time
    : existing.reminder_time;

  await db.execute(
    `UPDATE reminders
     SET title = ?,
         reminder_time = ?
     WHERE id = ?
       AND user_id = ?`,
    [
      title,
      reminderTime,
      reminderId,
      userId,
    ]
  );

  return await getReminderById(userId, reminderId);
};

// Mengubah status aktif/nonaktif pengingat.
export const updateReminderStatus = async (
  userId,
  reminderId,
  isActive
) => {
  // Pastikan pengingat ditemukan dan milik pengguna.
  await getReminderById(userId, reminderId);

  await db.execute(
    `UPDATE reminders
     SET is_active = ?
     WHERE id = ?
       AND user_id = ?`,
    [
      isActive ? 1 : 0,
      reminderId,
      userId,
    ]
  );

  return await getReminderById(userId, reminderId);
};

// Menghapus pengingat secara permanen.
export const deleteReminder = async (
  userId,
  reminderId
) => {
  // Pastikan pengingat ditemukan dan milik pengguna.
  await getReminderById(userId, reminderId);

  await db.execute(
    `DELETE FROM reminders
     WHERE id = ?
       AND user_id = ?`,
    [reminderId, userId]
  );

  return true;
};
