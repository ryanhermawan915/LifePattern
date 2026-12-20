
import db from '../config/database.js';

// Mengambil tanggal lokal berdasarkan timezone pengguna.
const getLocalDate = (timezone) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return formatter.format(new Date());
};

// Mengubah tanggal lokal pukul 00:00 menjadi UTC.
const localDateTimeToUTC = (date, timezone) => {
  const [year, month, day] = date.split('-').map(Number);
  const targetTime = Date.UTC(year, month - 1, day);

  let utcTime = targetTime;

  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(utcTime));

    const values = {};

    for (const part of parts) {
      values[part.type] = Number(part.value);
    }

    const representedTime = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second
    );

    utcTime += targetTime - representedTime;
  }

  return new Date(utcTime);
};

// Mengambil tanggal berikutnya.
const getNextDate = (date) => {
  const [year, month, day] = date.split('-').map(Number);

  return new Date(
    Date.UTC(year, month - 1, day + 1)
  ).toISOString().slice(0, 10);
};

// Memvalidasi format tanggal YYYY-MM-DD.
const isValidDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
};

// Menentukan batas periode berdasarkan jenis target.
const getGoalPeriod = (date, period) => {
  const [year, month, day] = date.split('-').map(Number);

  // Periode harian.
  if (period === 'daily') {
    return {
      startDate: date,
      endDate: date,
    };
  }

  // Periode mingguan: Senin sampai Minggu.
  if (period === 'weekly') {
    const selectedDate = new Date(
      Date.UTC(year, month - 1, day)
    );

    const dayOfWeek = selectedDate.getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;

    const monday = new Date(
      Date.UTC(year, month - 1, day - daysSinceMonday)
    );

    const startDate = monday.toISOString().slice(0, 10);

    let endDate = startDate;

    for (let i = 0; i < 6; i++) {
      endDate = getNextDate(endDate);
    }

    return {
      startDate,
      endDate,
    };
  }

  // Periode bulanan: tanggal 1 sampai akhir bulan.
  const startDate =
    `${year}-${String(month).padStart(2, '0')}-01`;

  const endDate = new Date(
    Date.UTC(year, month, 0)
  ).toISOString().slice(0, 10);

  return {
    startDate,
    endDate,
  };
};

// Mengubah nilai tanggal database menjadi YYYY-MM-DD.
const formatDate = (value) => {
  if (!value) return null;

  if (typeof value === 'string') {
    return value.slice(0, 10);
  }

  return value.toISOString().slice(0, 10);
};

// Mengambil semua target milik pengguna.
export const getAllGoals = async (userId) => {
  const [goals] = await db.execute(
    `SELECT
       g.id,
       g.category_id,
       c.name AS category_name,
       c.color AS category_color,
       g.target_minutes,
       g.target_type,
       g.period,
       g.start_date,
       g.end_date,
       g.is_active,
       g.created_at,
       g.updated_at
     FROM activity_goals g
     LEFT JOIN categories c
       ON c.id = g.category_id
       AND c.user_id = g.user_id
     WHERE g.user_id = ?
     ORDER BY g.created_at DESC`,
    [userId]
  );

  return goals;
};

// Mengambil detail target.
export const getGoalById = async (userId, goalId) => {
  const [goals] = await db.execute(
    `SELECT
       g.id,
       g.category_id,
       c.name AS category_name,
       c.color AS category_color,
       g.target_minutes,
       g.target_type,
       g.period,
       g.start_date,
       g.end_date,
       g.is_active,
       g.created_at,
       g.updated_at
     FROM activity_goals g
     LEFT JOIN categories c
       ON c.id = g.category_id
       AND c.user_id = g.user_id
     WHERE g.id = ?
       AND g.user_id = ?
     LIMIT 1`,
    [goalId, userId]
  );

  if (goals.length === 0) {
    const error = new Error('Target tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }

  return goals[0];
};

// Memastikan kategori aktif dan milik pengguna.
const validateGoalCategory = async (
  connection,
  userId,
  categoryId
) => {
  const [categories] = await connection.execute(
    `SELECT id
     FROM categories
     WHERE id = ?
       AND user_id = ?
       AND deleted_at IS NULL
     LIMIT 1
     FOR UPDATE`,
    [categoryId, userId]
  );

  if (categories.length === 0) {
    const error = new Error(
      'Kategori tidak ditemukan atau sudah dihapus.'
    );

    error.statusCode = 404;
    throw error;
  }
};

// Membuat target baru.
export const createGoal = async (userId, data) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Pastikan kategori milik pengguna dan masih aktif.
    await validateGoalCategory(
      connection,
      userId,
      data.category_id
    );

    const [result] = await connection.execute(
      `INSERT INTO activity_goals (
         user_id,
         category_id,
         target_minutes,
         target_type,
         period,
         start_date,
         end_date,
         is_active
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        userId,
        data.category_id,
        data.target_minutes,
        data.target_type,
        data.period,
        data.start_date,
        data.end_date ?? null,
      ]
    );

    await connection.commit();

    return await getGoalById(userId, result.insertId);
  } catch (error) {
    await connection.rollback();

    if (error.code === 'ER_DUP_ENTRY') {
      const duplicateError = new Error(
        'Target aktif untuk kategori dan periode tersebut sudah ada.'
      );

      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  } finally {
    connection.release();
  }
};

// Mengubah target.
export const updateGoal = async (userId, goalId, data) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Ambil target dan kunci baris selama transaksi.
    const [goals] = await connection.execute(
      `SELECT *
       FROM activity_goals
       WHERE id = ?
         AND user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [goalId, userId]
    );

    if (goals.length === 0) {
      const error = new Error('Target tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    const existing = goals[0];

    // Pertahankan nilai lama jika field tidak dikirim.
    const categoryId =
      data.category_id ?? existing.category_id;

    const targetMinutes =
      data.target_minutes ?? existing.target_minutes;

    const targetType =
      data.target_type ?? existing.target_type;

    const period =
      data.period ?? existing.period;

    const startDate =
      data.start_date ?? formatDate(existing.start_date);

    const endDate = Object.hasOwn(data, 'end_date')
      ? data.end_date
      : formatDate(existing.end_date);

    // Validasi rentang tanggal hasil penggabungan.
    if (endDate && endDate < startDate) {
      const error = new Error(
        'Tanggal akhir tidak boleh sebelum tanggal mulai.'
      );

      error.statusCode = 422;
      throw error;
    }

    // Periksa kategori jika kategori diubah.
    if (categoryId !== existing.category_id) {
      await validateGoalCategory(
        connection,
        userId,
        categoryId
      );
    }

    await connection.execute(
      `UPDATE activity_goals
       SET category_id = ?,
           target_minutes = ?,
           target_type = ?,
           period = ?,
           start_date = ?,
           end_date = ?
       WHERE id = ?
         AND user_id = ?`,
      [
        categoryId,
        targetMinutes,
        targetType,
        period,
        startDate,
        endDate,
        goalId,
        userId,
      ]
    );

    await connection.commit();

    return await getGoalById(userId, goalId);
  } catch (error) {
    await connection.rollback();

    if (error.code === 'ER_DUP_ENTRY') {
      const duplicateError = new Error(
        'Target aktif untuk kategori dan periode tersebut sudah ada.'
      );

      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  } finally {
    connection.release();
  }
};

// Menonaktifkan target.
export const deleteGoal = async (userId, goalId) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Ambil dan kunci target selama transaksi.
    const [goals] = await connection.execute(
      `SELECT id, is_active
       FROM activity_goals
       WHERE id = ?
         AND user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [goalId, userId]
    );

    // Pastikan target ditemukan dan milik pengguna.
    if (goals.length === 0) {
      const error = new Error('Target tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    // Nonaktifkan jika masih aktif.
    if (Number(goals[0].is_active) === 1) {
      await connection.execute(
        `UPDATE activity_goals
         SET is_active = 0
         WHERE id = ?
           AND user_id = ?`,
        [goalId, userId]
      );
    }

    await connection.commit();

    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Mengambil progres target berdasarkan aktivitas yang tercatat.
export const getGoalProgress = async (
  userId,
  goalId,
  requestedDate
) => {
  // 1. Ambil detail target.
  const goal = await getGoalById(userId, goalId);

  if (Number(goal.is_active) !== 1) {
    const error = new Error('Target sudah tidak aktif.');
    error.statusCode = 409;
    throw error;
  }

  // 2. Ambil timezone pengguna.
  const [users] = await db.execute(
    `SELECT timezone
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [userId]
  );

  if (users.length === 0) {
    const error = new Error('Pengguna tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }

  const timezone = users[0].timezone;

  // 3. Tentukan tanggal analisis.
  const date = requestedDate || getLocalDate(timezone);

  if (!isValidDate(date)) {
    const error = new Error('Format tanggal tidak valid.');
    error.statusCode = 422;
    throw error;
  }

  // 4. Pastikan tanggal berada dalam masa berlaku target.
  const goalStartDate = formatDate(goal.start_date);
  const goalEndDate = formatDate(goal.end_date);

  if (
    date < goalStartDate ||
    (goalEndDate && date > goalEndDate)
  ) {
    const error = new Error(
      'Target tidak berlaku pada tanggal yang dipilih.'
    );

    error.statusCode = 422;
    throw error;
  }

  // 5. Tentukan periode kalender.
  const period = getGoalPeriod(date, goal.period);

  // Batasi periode berdasarkan masa berlaku target.
  const effectiveStartDate =
    period.startDate < goalStartDate
      ? goalStartDate
      : period.startDate;

  const effectiveEndDate =
    goalEndDate && goalEndDate < period.endDate
      ? goalEndDate
      : period.endDate;

  // Batas akhir dibuat eksklusif.
  const nextDate = getNextDate(effectiveEndDate);

  // 6. Konversi batas tanggal lokal menjadi UTC.
  const startUTC = localDateTimeToUTC(
    effectiveStartDate,
    timezone
  );

  const endUTC = localDateTimeToUTC(
    nextDate,
    timezone
  );

  // 7. Ambil aktivitas completed kategori target.
  const [activities] = await db.execute(
    `SELECT
       id,
       DATE_FORMAT(
         start_time,
         '%Y-%m-%dT%H:%i:%sZ'
       ) AS start_time,
       DATE_FORMAT(
         end_time,
         '%Y-%m-%dT%H:%i:%sZ'
       ) AS end_time
     FROM activities
     WHERE user_id = ?
       AND category_id = ?
       AND status = 'completed'
       AND start_time < ?
       AND end_time > ?
     ORDER BY start_time ASC`,
    [
      userId,
      goal.category_id,
      endUTC.toISOString().slice(0, 19).replace('T', ' '),
      startUTC.toISOString().slice(0, 19).replace('T', ' '),
    ]
  );

  // 8. Hitung durasi aktivitas yang masuk periode.
  let actualSeconds = 0;

  for (const activity of activities) {
    const activityStart = new Date(
      activity.start_time
    ).getTime();

    const activityEnd = new Date(
      activity.end_time
    ).getTime();

    // Potong aktivitas sesuai batas periode.
    const actualStart = Math.max(
      activityStart,
      startUTC.getTime()
    );

    const actualEnd = Math.min(
      activityEnd,
      endUTC.getTime()
    );

    if (actualEnd > actualStart) {
      actualSeconds += Math.floor(
        (actualEnd - actualStart) / 1000
      );
    }
  }

  // 9. Hitung pencapaian target menggunakan detik.
  const targetMinutes = Number(goal.target_minutes);
  const targetSeconds = targetMinutes * 60;

  const actualMinutes = Math.round(
    actualSeconds / 60
  );

  const progressPercentage = Number(
    ((actualSeconds / targetSeconds) * 100).toFixed(2)
  );

  const remainingSeconds = Math.max(
    targetSeconds - actualSeconds,
    0
  );

  const exceededSeconds = Math.max(
    actualSeconds - targetSeconds,
    0
  );

  const remainingMinutes = Math.ceil(
    remainingSeconds / 60
  );

  const exceededMinutes = Math.ceil(
    exceededSeconds / 60
  );

  // 10. Tentukan status target.
  const today = getLocalDate(timezone);
  const periodCompleted = effectiveEndDate < today;

  let status;

  if (goal.target_type === 'minimum') {
    if (actualSeconds >= targetSeconds) {
      status = 'achieved';
    } else if (effectiveStartDate > today) {
      status = 'not_started';
    } else if (periodCompleted) {
      status = 'not_achieved';
    } else {
      status = 'in_progress';
    }
  } else {
    if (effectiveStartDate > today) {
      status = 'not_started';
    } else if (actualSeconds > targetSeconds) {
      status = 'exceeded';
    } else {
      status = 'within_limit';
    }
  }

  // 11. Kembalikan hasil progres.
  return {
    goal_id: goal.id,
    category_id: goal.category_id,
    category_name: goal.category_name,
    category_color: goal.category_color,
    target_minutes: targetMinutes,
    actual_seconds: actualSeconds,
    actual_minutes: actualMinutes,
    remaining_minutes: remainingMinutes,
    exceeded_minutes: exceededMinutes,
    progress_percentage: progressPercentage,
    target_type: goal.target_type,
    period: goal.period,
    period_start: effectiveStartDate,
    period_end: effectiveEndDate,
    timezone,
    activity_count: activities.length,
    status,
  };
};
