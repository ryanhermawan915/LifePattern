import db from '../config/database.js';

const DEFAULT_COLOR = '#4F7DF3';

// Mengambil semua kategori milik pengguna
export const getAllCategories = async (userId) => {
  const [categories] = await db.execute(
    `SELECT id, name, color, created_at, updated_at
     FROM categories
     WHERE user_id = ?
       AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [userId]
  );

  return categories;
};

// Mengambil detail kategori
export const getCategoryById = async (userId, categoryId) => {
  const [categories] = await db.execute(
    `SELECT id, name, color, created_at, updated_at
     FROM categories
     WHERE id = ?
       AND user_id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [categoryId, userId]
  );

  if (categories.length === 0) {
    const error = new Error('Kategori tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }

  return categories[0];
};

// Membuat kategori baru
export const createCategory = async (userId, data) => {
  const name = data.name.trim();
  const color = data.color || DEFAULT_COLOR;

  try {
    const [result] = await db.execute(
      `INSERT INTO categories (user_id, name, color)
       VALUES (?, ?, ?)`,
      [userId, name, color]
    );

    return await getCategoryById(userId, result.insertId);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      const duplicateError = new Error(
        'Nama kategori sudah digunakan.'
      );
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};

// Mengubah kategori

export const updateCategory = async (userId, categoryId, data) => {
  // Ambil kategori yang akan diperbarui
  const existingCategory = await getCategoryById(userId, categoryId);

  const name = data.name.trim();
  // Jika warna tidak dikirim, gunakan warna sebelumnya
  const color = data.color ?? existingCategory.color;

  try {
    await db.execute(
      `UPDATE categories
       SET name = ?, color = ?
       WHERE id = ?
         AND user_id = ?
         AND deleted_at IS NULL`,
      [name, color, categoryId, userId]
    );

    return await getCategoryById(userId, categoryId);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      const duplicateError = new Error('Nama kategori sudah digunakan.');
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};

// Soft delete kategori
export const deleteCategory = async (userId, categoryId) => {
  const [result] = await db.execute(
    `UPDATE categories
     SET deleted_at = UTC_TIMESTAMP()
     WHERE id = ?
       AND user_id = ?
       AND deleted_at IS NULL`,
    [categoryId, userId]
  );

  if (result.affectedRows === 0) {
    const error = new Error('Kategori tidak ditemukan.');
    error.statusCode = 404;
    throw error;
  }

  return true;
};
