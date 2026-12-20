import db from '../config/database.js';

// Mengambil tanggal lokal pengguna berdasarkan timezone.
const getLocalDate = (timezone) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return formatter.format(new Date());
};

// Mengubah tanggal dan jam lokal menjadi UTC.
// Database LifePattern menyimpan start_time dan end_time dalam UTC.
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

  const nextDate = new Date(
    Date.UTC(year, month - 1, day + 1)
  );

  return nextDate.toISOString().slice(0, 10);
};

// Validasi format tanggal YYYY-MM-DD.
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

// Daily Analytics.
export const getDailyAnalytics = async (userId, requestedDate) => {
  // Ambil timezone pengguna.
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

  // Gunakan tanggal lokal hari ini jika tanggal tidak diberikan.
  const date = requestedDate || getLocalDate(timezone);

  if (!isValidDate(date)) {
    const error = new Error('Format tanggal tidak valid.');
    error.statusCode = 422;
    throw error;
  }

  // Tentukan batas awal dan akhir hari berdasarkan timezone pengguna.
  const nextDate = getNextDate(date);

  const startUTC = localDateTimeToUTC(date, timezone);
  const endUTC = localDateTimeToUTC(nextDate, timezone);

  // Ambil aktivitas completed yang bersinggungan dengan tanggal tersebut.
  // DATE_FORMAT memastikan DATETIME dikembalikan sebagai string UTC.
  const [activities] = await db.execute(
    `SELECT
        a.id,
        a.category_id,
        a.activity_name,
        DATE_FORMAT(a.start_time, '%Y-%m-%dT%H:%i:%sZ') AS start_time,
        DATE_FORMAT(a.end_time, '%Y-%m-%dT%H:%i:%sZ') AS end_time,
        a.source,
        a.notes,
        c.name AS category_name,
        c.color AS category_color
     FROM activities a
     INNER JOIN categories c
        ON c.id = a.category_id
        AND c.user_id = a.user_id
     WHERE a.user_id = ?
       AND a.status = 'completed'
       AND a.start_time < ?
       AND a.end_time > ?
     ORDER BY a.start_time ASC`,
    [
      userId,
      endUTC.toISOString().slice(0, 19).replace('T', ' '),
      startUTC.toISOString().slice(0, 19).replace('T', ' '),
    ]
  );

  // Hitung durasi aktivitas yang benar-benar berada dalam tanggal tersebut.
  const dailyActivities = activities.map((activity) => {
    const activityStart = new Date(activity.start_time).getTime();
    const activityEnd = new Date(activity.end_time).getTime();

    const actualStart = Math.max(
      activityStart,
      startUTC.getTime()
    );

    const actualEnd = Math.min(
      activityEnd,
      endUTC.getTime()
    );

    const durationSeconds = Math.max(
      0,
      Math.floor((actualEnd - actualStart) / 1000)
    );

    return {
      id: activity.id,
      category_id: activity.category_id,
      activity_name: activity.activity_name,
      category_name: activity.category_name,
      category_color: activity.category_color,
      source: activity.source,
      notes: activity.notes,
      start_time: activity.start_time,
      end_time: activity.end_time,
      duration_seconds: durationSeconds,
      duration_minutes: Math.round(durationSeconds / 60),
    };
  });

  // Kelompokkan durasi berdasarkan kategori.
  const categoryMap = new Map();

  for (const activity of dailyActivities) {
    const categoryId = activity.category_id;

    if (!categoryMap.has(categoryId)) {
      categoryMap.set(categoryId, {
        category_id: categoryId,
        category_name: activity.category_name,
        category_color: activity.category_color,
        total_seconds: 0,
        activity_count: 0,
      });
    }

    const category = categoryMap.get(categoryId);

    category.total_seconds += activity.duration_seconds;
    category.activity_count += 1;
  }

  const totalSeconds = dailyActivities.reduce(
    (total, activity) => total + activity.duration_seconds,
    0
  );

  const categories = Array.from(categoryMap.values())
    .map((category) => ({
      ...category,
      total_minutes: Math.round(category.total_seconds / 60),
      percentage: totalSeconds > 0
        ? Number(
            ((category.total_seconds / totalSeconds) * 100).toFixed(2)
          )
        : 0,
    }))
    .sort((a, b) => b.total_seconds - a.total_seconds);

  return {
    date,
    timezone,
    summary: {
      total_seconds: totalSeconds,
      total_minutes: Math.round(totalSeconds / 60),
      activity_count: dailyActivities.length,
      category_count: categories.length,
    },
    categories,
    activities: dailyActivities,
  };
};


// Weekly Analytics.
export const getWeeklyAnalytics = async (userId, requestedDate) => {
  // Ambil timezone pengguna.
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

  // Gunakan tanggal lokal hari ini jika tidak diberikan.
  const date = requestedDate || getLocalDate(timezone);

  if (!isValidDate(date)) {
    const error = new Error('Format tanggal tidak valid.');
    error.statusCode = 422;
    throw error;
  }

  // Menentukan hari Senin dari tanggal yang dipilih.
  const [year, month, day] = date.split('-').map(Number);

  const selectedDate = new Date(
    Date.UTC(year, month - 1, day)
  );

  const dayOfWeek = selectedDate.getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;

  const monday = new Date(
    Date.UTC(year, month - 1, day - daysSinceMonday)
  );

  const startDate = monday.toISOString().slice(0, 10);

  // Batas akhir periode adalah Senin minggu berikutnya (eksklusif).
  let endDate = startDate;

  for (let i = 0; i < 7; i++) {
    endDate = getNextDate(endDate);
  }

  // Konversi batas periode ke UTC.
  const startUTC = localDateTimeToUTC(startDate, timezone);
  const endUTC = localDateTimeToUTC(endDate, timezone);

  // Ambil aktivitas completed yang bersinggungan dengan minggu tersebut.
  const [activities] = await db.execute(
    `SELECT
        a.id,
        a.category_id,
        a.activity_name,
        DATE_FORMAT(a.start_time, '%Y-%m-%dT%H:%i:%sZ') AS start_time,
        DATE_FORMAT(a.end_time, '%Y-%m-%dT%H:%i:%sZ') AS end_time,
        a.source,
        a.notes,
        c.name AS category_name,
        c.color AS category_color
     FROM activities a
     INNER JOIN categories c
        ON c.id = a.category_id
        AND c.user_id = a.user_id
     WHERE a.user_id = ?
       AND a.status = 'completed'
       AND a.start_time < ?
       AND a.end_time > ?
     ORDER BY a.start_time ASC`,
    [
      userId,
      endUTC.toISOString().slice(0, 19).replace('T', ' '),
      startUTC.toISOString().slice(0, 19).replace('T', ' '),
    ]
  );

  // Menyiapkan ringkasan tujuh hari.
  const dailyMap = new Map();

  const dayNames = [
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
    'Minggu',
  ];

  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(
      Date.UTC(year, month - 1, day - daysSinceMonday + i)
    );

    const dateKey = currentDate.toISOString().slice(0, 10);

    dailyMap.set(dateKey, {
      date: dateKey,
      day_name: dayNames[i],
      total_seconds: 0,
      activity_count: 0,
    });
  }

  // Menyiapkan ringkasan kategori.
  const categoryMap = new Map();

  // Menghitung durasi setiap aktivitas pada masing-masing hari.
  const weeklyActivities = activities.map((activity) => {
    const activityStart = new Date(activity.start_time).getTime();
    const activityEnd = new Date(activity.end_time).getTime();

    let activityTotalSeconds = 0;

    for (const [dateKey, daily] of dailyMap.entries()) {
      const nextDateKey = getNextDate(dateKey);

      const dayStart = localDateTimeToUTC(
        dateKey,
        timezone
      ).getTime();

      const dayEnd = localDateTimeToUTC(
        nextDateKey,
        timezone
      ).getTime();

      const actualStart = Math.max(
        activityStart,
        dayStart
      );

      const actualEnd = Math.min(
        activityEnd,
        dayEnd
      );

      if (actualEnd > actualStart) {
        const durationSeconds = Math.floor(
          (actualEnd - actualStart) / 1000
        );

        daily.total_seconds += durationSeconds;
        daily.activity_count += 1;

        activityTotalSeconds += durationSeconds;
      }
    }

    // Akumulasi berdasarkan kategori.
    if (!categoryMap.has(activity.category_id)) {
      categoryMap.set(activity.category_id, {
        category_id: activity.category_id,
        category_name: activity.category_name,
        category_color: activity.category_color,
        total_seconds: 0,
        activity_count: 0,
      });
    }

    const category = categoryMap.get(activity.category_id);

    category.total_seconds += activityTotalSeconds;
    category.activity_count += 1;

    return {
      id: activity.id,
      category_id: activity.category_id,
      activity_name: activity.activity_name,
      category_name: activity.category_name,
      category_color: activity.category_color,
      source: activity.source,
      notes: activity.notes,
      start_time: activity.start_time,
      end_time: activity.end_time,
      duration_seconds: activityTotalSeconds,
      duration_minutes: Math.round(
        activityTotalSeconds / 60
      ),
    };
  });

  // Total seluruh aktivitas selama satu minggu.
  const totalSeconds = Array.from(dailyMap.values()).reduce(
    (total, daily) => total + daily.total_seconds,
    0
  );

  // Format ringkasan harian.
  const dailySummary = Array.from(dailyMap.values()).map(
    (daily) => ({
      ...daily,
      total_minutes: Math.round(daily.total_seconds / 60),
    })
  );

  // Format ringkasan kategori.
  const categories = Array.from(categoryMap.values())
    .map((category) => ({
      ...category,
      total_minutes: Math.round(
        category.total_seconds / 60
      ),
      percentage: totalSeconds > 0
        ? Number(
            (
              (category.total_seconds / totalSeconds) * 100
            ).toFixed(2)
          )
        : 0,
    }))
    .sort((a, b) => b.total_seconds - a.total_seconds);

    let sundayDate = startDate;

    for (let i = 0; i < 6; i++) {
    sundayDate = getNextDate(sundayDate);
    }

  return {
    period: {
        start_date: startDate,
        end_date: sundayDate,
        timezone,
    },
    summary: {
      total_seconds: totalSeconds,
      total_minutes: Math.round(totalSeconds / 60),
      activity_count: weeklyActivities.length,
      category_count: categories.length,
    },
    daily: dailySummary,
    categories,
    activities: weeklyActivities,
  };
};


export const getMonthlyAnalytics = async (userId, requestedDate) => {
  // 1. Ambil timezone pengguna
  const [users] = await db.execute(
    'SELECT timezone FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (users.length === 0) {
    throw new Error('Pengguna tidak ditemukan.');
  }

  const timezone = users[0].timezone;

  // 2. Tentukan tanggal analisis
  const date = requestedDate || getLocalDate(timezone);

  if (!isValidDate(date)) {
    const error = new Error('Format tanggal tidak valid.');
    error.statusCode = 422;
    throw error;
  }

  // 3. Tentukan awal dan akhir bulan
  const [year, month] = date.split('-').map(Number);

  const startDate =
    `${year}-${String(month).padStart(2, '0')}-01`;

  const nextMonthDate = new Date(
    Date.UTC(year, month, 1)
  ).toISOString().slice(0, 10);

  const endDate = new Date(
    Date.UTC(year, month, 0)
  ).toISOString().slice(0, 10);

  // 4. Konversi batas bulan ke UTC
  const startUTC = localDateTimeToUTC(
    startDate,
    timezone
  );

  const endUTC = localDateTimeToUTC(
    nextMonthDate,
    timezone
  );

  // 5. Ambil aktivitas yang beririsan dengan bulan tersebut
  const [rows] = await db.execute(
    `
    SELECT
      a.id,
      a.category_id,
      a.activity_name,
      DATE_FORMAT(a.start_time, '%Y-%m-%dT%H:%i:%sZ') AS start_time,
      DATE_FORMAT(a.end_time, '%Y-%m-%dT%H:%i:%sZ') AS end_time,
      a.source,
      a.notes,
      c.name AS category_name,
      c.color AS category_color
    FROM activities a
    INNER JOIN categories c
      ON c.id = a.category_id
      AND c.user_id = a.user_id
    WHERE a.user_id = ?
      AND a.status = 'completed'
      AND a.start_time < ?
      AND a.end_time > ?
    ORDER BY a.start_time ASC
    `,
    [userId, endUTC, startUTC]
  );

  // 6. Siapkan ringkasan setiap tanggal
  const dailyMap = new Map();

  let currentDate = startDate;

  while (currentDate < nextMonthDate) {
    dailyMap.set(currentDate, {
      date: currentDate,
      total_seconds: 0,
      activity_count: 0,
      total_minutes: 0,
    });

    currentDate = getNextDate(currentDate);
  }

  // 7. Siapkan agregasi kategori dan aktivitas
  const categoryMap = new Map();
  const monthlyActivities = [];

  // 8. Proses setiap aktivitas
  for (const activity of rows) {
    const activityStart = new Date(activity.start_time);
    const activityEnd = new Date(activity.end_time);

    const clippedStart =
      activityStart > startUTC
        ? activityStart
        : startUTC;

    const clippedEnd =
      activityEnd < endUTC
        ? activityEnd
        : endUTC;

    const durationSeconds = Math.floor(
      (clippedEnd.getTime() - clippedStart.getTime()) / 1000
    );

    if (durationSeconds <= 0) {
      continue;
    }

    // Agregasi aktivitas per tanggal
    let currentDay = startDate;

    while (currentDay < nextMonthDate) {
      const dayStart = localDateTimeToUTC(
        currentDay,
        timezone
      );

      const dayEnd = localDateTimeToUTC(
        getNextDate(currentDay),
        timezone
      );

      const overlapStart =
        activityStart > dayStart
          ? activityStart
          : dayStart;

      const overlapEnd =
        activityEnd < dayEnd
          ? activityEnd
          : dayEnd;

      if (overlapEnd > overlapStart) {
        const seconds = Math.floor(
          (overlapEnd.getTime() - overlapStart.getTime()) / 1000
        );

        const daily = dailyMap.get(currentDay);

        daily.total_seconds += seconds;
        daily.activity_count += 1;
      }

      currentDay = getNextDate(currentDay);
    }

    // Agregasi kategori
    const categoryId = activity.category_id;

    if (!categoryMap.has(categoryId)) {
      categoryMap.set(categoryId, {
        category_id: categoryId,
        category_name: activity.category_name,
        category_color: activity.category_color,
        total_seconds: 0,
        activity_count: 0,
      });
    }

    const category = categoryMap.get(categoryId);

    category.total_seconds += durationSeconds;
    category.activity_count += 1;

    // Simpan aktivitas
    monthlyActivities.push({
      id: activity.id,
      category_id: activity.category_id,
      activity_name: activity.activity_name,
      category_name: activity.category_name,
      category_color: activity.category_color,
      source: activity.source,
      notes: activity.notes,
      start_time: activity.start_time,
      end_time: activity.end_time,
      duration_seconds: durationSeconds,
      duration_minutes: Math.round(durationSeconds / 60),
    });
  }

  // 9. Format ringkasan harian
  const dailySummary = Array.from(
    dailyMap.values()
  ).map((daily) => ({
    ...daily,
    total_minutes: Math.round(
      daily.total_seconds / 60
    ),
  }));

  // 10. Format kategori dan persentase
  const totalSeconds = monthlyActivities.reduce(
    (total, activity) =>
      total + activity.duration_seconds,
    0
  );

  const categories = Array.from(
    categoryMap.values()
  ).map((category) => ({
    ...category,
    total_minutes: Math.round(
      category.total_seconds / 60
    ),
    percentage:
      totalSeconds > 0
        ? Number(
            (
              (category.total_seconds / totalSeconds) *
              100
            ).toFixed(2)
          )
        : 0,
  }));

  // 11. Kembalikan hasil analitik bulanan
  return {
    period: {
      start_date: startDate,
      end_date: endDate,
      timezone,
    },
    summary: {
      total_seconds: totalSeconds,
      total_minutes: Math.round(totalSeconds / 60),
      activity_count: monthlyActivities.length,
      category_count: categories.length,
    },
    daily: dailySummary,
    categories,
    activities: monthlyActivities,
  };
};


export const getCategoryAnalytics = async (
  userId,
  requestedStartDate,
  requestedEndDate
) => {
  // 1. Ambil timezone pengguna
  const [users] = await db.execute(
    'SELECT timezone FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (users.length === 0) {
    const error = new Error('Pengguna tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }

  const timezone = users[0].timezone;

  // 2. Tentukan periode analisis
  let startDate;
  let endDate;

  if (!requestedStartDate && !requestedEndDate) {
    // Default: bulan berjalan
    const today = getLocalDate(timezone);
    const [year, month] = today.split('-').map(Number);

    startDate =
      `${year}-${String(month).padStart(2, '0')}-01`;

    endDate = new Date(
      Date.UTC(year, month, 0)
    ).toISOString().slice(0, 10);
  } else if (!requestedStartDate || !requestedEndDate) {
    const error = new Error(
      'Tanggal awal dan tanggal akhir harus diisi.'
    );
    error.statusCode = 422;
    throw error;
  } else {
    startDate = requestedStartDate;
    endDate = requestedEndDate;
  }

  // 3. Validasi tanggal
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    const error = new Error('Format tanggal tidak valid.');
    error.statusCode = 422;
    throw error;
  }

  if (startDate > endDate) {
    const error = new Error(
      'Tanggal awal tidak boleh melebihi tanggal akhir.'
    );
    error.statusCode = 422;
    throw error;
  }

  // 4. Tentukan batas periode dalam UTC
  const nextDate = getNextDate(endDate);

  const startUTC = localDateTimeToUTC(
    startDate,
    timezone
  );

  const endUTC = localDateTimeToUTC(
    nextDate,
    timezone
  );

  // 5. Ambil aktivitas yang beririsan dengan periode
  const [rows] = await db.execute(
    `
    SELECT
      a.id,
      a.category_id,
      a.start_time,
      a.end_time,
      c.name AS category_name,
      c.color AS category_color
    FROM activities a
    INNER JOIN categories c
      ON c.id = a.category_id
      AND c.user_id = a.user_id
    WHERE a.user_id = ?
      AND a.status = 'completed'
      AND a.start_time < ?
      AND a.end_time > ?
    ORDER BY a.start_time ASC
    `,
    [userId, endUTC, startUTC]
  );

  // 6. Siapkan agregasi kategori
  const categoryMap = new Map();

  let totalSeconds = 0;
  let totalActivityCount = 0;

  // 7. Hitung durasi setiap aktivitas
  for (const activity of rows) {
    const activityStart = new Date(activity.start_time);
    const activityEnd = new Date(activity.end_time);

    const clippedStart =
      activityStart > startUTC
        ? activityStart
        : startUTC;

    const clippedEnd =
      activityEnd < endUTC
        ? activityEnd
        : endUTC;

    const durationSeconds = Math.floor(
      (clippedEnd.getTime() - clippedStart.getTime()) / 1000
    );

    if (durationSeconds <= 0) {
      continue;
    }

    const categoryId = activity.category_id;

    if (!categoryMap.has(categoryId)) {
      categoryMap.set(categoryId, {
        category_id: categoryId,
        category_name: activity.category_name,
        category_color: activity.category_color,
        total_seconds: 0,
        activity_count: 0,
      });
    }

    const category = categoryMap.get(categoryId);

    category.total_seconds += durationSeconds;
    category.activity_count += 1;

    totalSeconds += durationSeconds;
    totalActivityCount += 1;
  }

  // 8. Hitung persentase dan format kategori
  const categories = Array.from(
    categoryMap.values()
  )
    .map((category) => ({
      ...category,
      total_minutes: Math.round(
        category.total_seconds / 60
      ),
      percentage:
        totalSeconds > 0
          ? Number(
              (
                (category.total_seconds / totalSeconds) *
                100
              ).toFixed(2)
            )
          : 0,
    }))
    .sort(
      (a, b) => b.total_seconds - a.total_seconds
    );

  // 9. Kembalikan hasil analitik kategori
  return {
    period: {
      start_date: startDate,
      end_date: endDate,
      timezone,
    },
    summary: {
      total_seconds: totalSeconds,
      total_minutes: Math.round(totalSeconds / 60),
      activity_count: totalActivityCount,
      category_count: categories.length,
    },
    categories,
  };
};
