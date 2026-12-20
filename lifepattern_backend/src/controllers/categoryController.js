import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../services/categoryService.js';

// GET semua kategori
export const index = async (req, res, next) => {
  try {
    const categories = await getAllCategories(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Kategori berhasil diambil.',
      data: {
        categories,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET detail kategori
export const show = async (req, res, next) => {
  try {
    const category = await getCategoryById(
      req.user.id,
      Number(req.params.id)
    );

    res.status(200).json({
      success: true,
      message: 'Detail kategori berhasil diambil.',
      data: {
        category,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST kategori baru
export const store = async (req, res, next) => {
  try {
    const category = await createCategory(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil dibuat.',
      data: {
        category,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT update kategori
export const update = async (req, res, next) => {
  try {
    const category = await updateCategory(
      req.user.id,
      Number(req.params.id),
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui.',
      data: {
        category,
      },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE kategori
export const destroy = async (req, res, next) => {
  try {
    await deleteCategory(
      req.user.id,
      Number(req.params.id)
    );

    res.status(200).json({
      success: true,
      message: 'Kategori berhasil dihapus.',
    });
  } catch (error) {
    next(error);
  }
};
