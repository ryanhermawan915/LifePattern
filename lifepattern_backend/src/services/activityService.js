import db from '../config/database.js';

// Mengubah waktu ISO 8601 menjadi format UTC untuk MySQL DATETIME
const toMySQLDateTime = (dateTime) => {
  return new Date(dateTime)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
};

// Membuat aktivitas manual
export const createManualActivity = async (userId, data) => {
  const connection = await db.getConnection();

  try {
    const startTime = new Date(data.start_time);
    const endTime = new Date(data.end_time);

    // Validasi rentang waktu
    if (endTime <= startTime) {
      const error = new Error(
        'Waktu selesai harus lebih besar daripada waktu mulai.'
      );
      error.statusCode = 422;
      throw error;
    }

    // Aktivitas manual tidak boleh berada di masa depan
    const now = new Date();

    if (startTime > now || endTime > now) {
      const error = new Error(
        'Aktivitas tidak boleh dicatat pada waktu mendatang.'
      );
      error.statusCode = 422;
      throw error;
    }

    const startDateTime = toMySQLDateTime(data.start_time);
    const endDateTime = toMySQLDateTime(data.end_time);

    await connection.beginTransaction();

    // Mengunci baris pengguna untuk mencegah
    // dua request aktivitas berjalan bersamaan
    const [users] = await connection.execute(
      `SELECT id
       FROM users
       WHERE id = ?
       FOR UPDATE`,
      [userId]
    );

    if (users.length === 0) {
      const error = new Error('Pengguna tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    // Pastikan kategori aktif dan dimiliki pengguna
    const [categories] = await connection.execute(
      `SELECT id
       FROM categories
       WHERE id = ?
         AND user_id = ?
         AND deleted_at IS NULL
       LIMIT 1`,
      [data.category_id, userId]
    );

    if (categories.length === 0) {
      const error = new Error(
        'Kategori tidak ditemukan atau sudah tidak aktif.'
      );
      error.statusCode = 404;
      throw error;
    }

    // Periksa apakah waktu aktivitas bertabrakan
    const [overlappingActivities] = await connection.execute(
      `SELECT id
       FROM activities
       WHERE user_id = ?
         AND status <> 'cancelled'
         AND start_time < ?
         AND (end_time IS NULL OR end_time > ?)
       LIMIT 1`,
      [userId, endDateTime, startDateTime]
    );

    if (overlappingActivities.length > 0) {
      const error = new Error(
        'Aktivitas bertabrakan dengan aktivitas lain.'
      );
      error.statusCode = 409;
      throw error;
    }

    // Simpan aktivitas manual
    const [result] = await connection.execute(
      `INSERT INTO activities (
        user_id,
        category_id,
        activity_name,
        start_time,
        end_time,
        source,
        status,
        notes
      )
      VALUES (?, ?, ?, ?, ?, 'manual', 'completed', ?)`,
      [
        userId,
        data.category_id,
        data.activity_name.trim(),
        startDateTime,
        endDateTime,
        data.notes?.trim() || null,
      ]
    );

    // Ambil data aktivitas yang baru dibuat
    const [activities] = await connection.execute(
      `SELECT
        id,
        user_id,
        category_id,
        activity_name,
        start_time,
        end_time,
        source,
        status,
        notes,
        created_at,
        updated_at
       FROM activities
       WHERE id = ?
         AND user_id = ?
       LIMIT 1`,
      [result.insertId, userId]
    );

    await connection.commit();

    return activities[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};


// Mengubah tanggal lokal menjadi awal hari dalam UTC
const localDateToUTC = (dateString, timeZone) => {
  const [year, month, day] = dateString.split('-').map(Number);

  const targetTime = Date.UTC(year, month - 1, day);
  let utcTime = targetTime;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  // Menyesuaikan waktu berdasarkan zona waktu pengguna
  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(utcTime));
    const values = {};

    for (const part of parts) {
      if (part.type !== 'literal') {
        values[part.type] = Number(part.value);
      }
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

  return new Date(utcTime).toISOString().slice(0, 19)
    .replace('T', ' ');
};

// Mendapatkan tanggal berikutnya
const getNextDate = (dateString) => {
  const [year, month, day] = dateString.split('-').map(Number);

  const nextDate = new Date(Date.UTC(year, month - 1, day + 1));

  return nextDate.toISOString().slice(0, 10);
};

// Mengambil seluruh riwayat aktivitas pengguna
export const getAllActivities = async (userId, filters = {}) => {
  // Pengaturan pagination
  const page = Number(filters.page) || 1;
  const limit = Number(filters.limit) || 10;
  const offset = (page - 1) * limit;

  // Ambil zona waktu pengguna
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

  const timeZone = users[0].timezone || 'Asia/Jakarta';

  // Kondisi query
  const conditions = ['a.user_id = ?'];
  const params = [userId];

  // Filter kategori
  if (filters.category_id) {
    conditions.push('a.category_id = ?');
    params.push(Number(filters.category_id));
  }

  // Pencarian nama aktivitas
  if (filters.search) {
    conditions.push('a.activity_name LIKE ?');
    params.push(`%${filters.search.trim()}%`);
  }

  // Filter tanggal berdasarkan zona waktu pengguna
  if (filters.start_date) {
    const startDateUTC = localDateToUTC(
      filters.start_date,
      timeZone
    );

    conditions.push(
      '(a.end_time IS NULL OR a.end_time > ?)'
    );

    params.push(startDateUTC);
  }

  if (filters.end_date) {
    const nextDate = getNextDate(filters.end_date);

    const endDateUTC = localDateToUTC(
      nextDate,
      timeZone
    );

    conditions.push('a.start_time < ?');
    params.push(endDateUTC);
  }

  const whereClause = conditions.join(' AND ');

  // Hitung total aktivitas sesuai filter
  const [countResult] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM activities a
     WHERE ${whereClause}`,
    params
  );

  const total = Number(countResult[0].total);

  // Ambil data aktivitas beserta kategori
  const [activities] = await db.execute(
    `SELECT
       a.id,
       a.user_id,
       a.category_id,
       a.activity_name,
       a.start_time,
       a.end_time,
       a.source,
       a.status,
       a.notes,
       a.created_at,
       a.updated_at,
       c.name AS category_name,
       c.color AS category_color
     FROM activities a
     LEFT JOIN categories c
       ON c.id = a.category_id
       AND c.user_id = a.user_id
     WHERE ${whereClause}
     ORDER BY a.start_time DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    activities,
    pagination: {
      current_page: page,
      per_page: limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  };
};


// Memulai timer aktivitas
export const startTimer = async (userId, data) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Mengunci baris pengguna agar request timer
    // dari pengguna yang sama diproses secara bergantian
    const [users] = await connection.execute(
      `SELECT id
       FROM users
       WHERE id = ?
       FOR UPDATE`,
      [userId]
    );

    if (users.length === 0) {
      const error = new Error('Pengguna tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    // Pastikan kategori aktif dan dimiliki pengguna
    const [categories] = await connection.execute(
      `SELECT id
       FROM categories
       WHERE id = ?
         AND user_id = ?
         AND deleted_at IS NULL
       LIMIT 1`,
      [data.category_id, userId]
    );

    if (categories.length === 0) {
      const error = new Error(
        'Kategori tidak ditemukan atau sudah tidak aktif.'
      );
      error.statusCode = 404;
      throw error;
    }

    // Pastikan pengguna belum memiliki timer aktif
    const [activeTimers] = await connection.execute(
      `SELECT id
       FROM activities
       WHERE user_id = ?
         AND source = 'timer'
         AND status = 'running'
       LIMIT 1`,
      [userId]
    );

    if (activeTimers.length > 0) {
      const error = new Error(
        'Kamu masih memiliki timer yang sedang berjalan.'
      );
      error.statusCode = 409;
      throw error;
    }

    // Periksa aktivitas yang sedang berlangsung saat ini
    const [overlappingActivities] = await connection.execute(
      `SELECT id
       FROM activities
       WHERE user_id = ?
         AND status <> 'cancelled'
         AND start_time <= UTC_TIMESTAMP()
         AND (end_time IS NULL OR end_time > UTC_TIMESTAMP())
       LIMIT 1`,
      [userId]
    );

    if (overlappingActivities.length > 0) {
      const error = new Error(
        'Timer tidak dapat dimulai karena terdapat aktivitas lain yang sedang berlangsung.'
      );
      error.statusCode = 409;
      throw error;
    }

    // Simpan timer menggunakan waktu server/database
    const [result] = await connection.execute(
      `INSERT INTO activities (
        user_id,
        category_id,
        activity_name,
        start_time,
        end_time,
        source,
        status,
        notes
      )
      VALUES (
        ?, ?, ?, UTC_TIMESTAMP(), NULL, 'timer', 'running', ?
      )`,
      [
        userId,
        data.category_id,
        data.activity_name.trim(),
        data.notes?.trim() || null,
      ]
    );

    // Ambil data timer yang baru dibuat
    const [activities] = await connection.execute(
      `SELECT
        id,
        user_id,
        category_id,
        activity_name,
        start_time,
        end_time,
        source,
        status,
        notes,
        created_at,
        updated_at
       FROM activities
       WHERE id = ?
         AND user_id = ?
       LIMIT 1`,
      [result.insertId, userId]
    );

    await connection.commit();

    return activities[0];
  } catch (error) {
    await connection.rollback();

    // Perlindungan tambahan dari unique constraint database
    if (error.code === 'ER_DUP_ENTRY') {
      const duplicateError = new Error(
        'Kamu masih memiliki timer yang sedang berjalan.'
      );
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  } finally {
    connection.release();
  }
};


 // Menyelesaikan timer aktivitas
export const stopTimer = async (userId) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Mengunci pengguna agar proses timer tidak bertabrakan
    // dengan request aktivitas lain dari pengguna yang sama
    const [users] = await connection.execute(
      `SELECT id
       FROM users
       WHERE id = ?
       FOR UPDATE`,
      [userId]
    );

    if (users.length === 0) {
      const error = new Error('Pengguna tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    // Cari timer aktif milik pengguna
    const [activeTimers] = await connection.execute(
      `SELECT id
       FROM activities
       WHERE user_id = ?
         AND source = 'timer'
         AND status = 'running'
       LIMIT 1
       FOR UPDATE`,
      [userId]
    );

    if (activeTimers.length === 0) {
      const error = new Error(
        'Tidak ada timer yang sedang berjalan.'
      );
      error.statusCode = 404;
      throw error;
    }

    const timerId = activeTimers[0].id;

    // Selesaikan timer menggunakan waktu database
    await connection.execute(
      `UPDATE activities
       SET
         end_time = UTC_TIMESTAMP(),
         status = 'completed'
       WHERE id = ?
         AND user_id = ?
         AND source = 'timer'
         AND status = 'running'`,
      [timerId, userId]
    );

    // Ambil data timer yang telah diselesaikan
    const [activities] = await connection.execute(
      `SELECT
        id,
        user_id,
        category_id,
        activity_name,
        start_time,
        end_time,
        source,
        status,
        notes,
        created_at,
        updated_at
       FROM activities
       WHERE id = ?
         AND user_id = ?
       LIMIT 1`,
      [timerId, userId]
    );

    await connection.commit();

    return activities[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};


 // Membatalkan timer aktivitas
export const cancelTimer = async (userId) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Mengunci pengguna agar proses timer tidak bertabrakan
    const [users] = await connection.execute(
      `SELECT id
       FROM users
       WHERE id = ?
       FOR UPDATE`,
      [userId]
    );

    if (users.length === 0) {
      const error = new Error('Pengguna tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    // Cari timer aktif milik pengguna
    const [activeTimers] = await connection.execute(
      `SELECT id
       FROM activities
       WHERE user_id = ?
         AND source = 'timer'
         AND status = 'running'
       LIMIT 1
       FOR UPDATE`,
      [userId]
    );

    if (activeTimers.length === 0) {
      const error = new Error(
        'Tidak ada timer yang sedang berjalan.'
      );
      error.statusCode = 404;
      throw error;
    }

    const timerId = activeTimers[0].id;

    // Batalkan timer menggunakan waktu database
    await connection.execute(
      `UPDATE activities
       SET
         end_time = UTC_TIMESTAMP(),
         status = 'cancelled'
       WHERE id = ?
         AND user_id = ?
         AND source = 'timer'
         AND status = 'running'`,
      [timerId, userId]
    );

    // Ambil data timer yang telah dibatalkan
    const [activities] = await connection.execute(
      `SELECT
        id,
        user_id,
        category_id,
        activity_name,
        start_time,
        end_time,
        source,
        status,
        notes,
        created_at,
        updated_at
       FROM activities
       WHERE id = ?
         AND user_id = ?
       LIMIT 1`,
      [timerId, userId]
    );

    await connection.commit();

    return activities[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};


// Mengambil timer yang sedang berjalan
export const getActiveTimer = async (userId) => {
  const [activities] = await db.execute(
    `SELECT
       a.id,
       a.user_id,
       a.category_id,
       a.activity_name,
       a.start_time,
       a.end_time,
       a.source,
       a.status,
       a.notes,
       a.created_at,
       a.updated_at,
       c.name AS category_name,
       c.color AS category_color
     FROM activities a
     LEFT JOIN categories c
       ON c.id = a.category_id
       AND c.user_id = a.user_id
     WHERE a.user_id = ?
       AND a.source = 'timer'
       AND a.status = 'running'
     LIMIT 1`,
    [userId]
  );

  // Jika tidak ada timer aktif
  if (activities.length === 0) {
    return null;
  }

  return activities[0];
};
