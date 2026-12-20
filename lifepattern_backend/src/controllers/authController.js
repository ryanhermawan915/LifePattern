import {
  registerUser,
  loginUser,
  refreshUserToken,
  logoutUser,
} from '../services/authService.js';

export const register = async (req, res, next) => {
  try {
    const result = await registerUser(req.body);

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);

    res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token wajib dikirim.',
      });
    }

    const result = await refreshUserToken(refreshToken);

    res.status(200).json({
      success: true,
      message: 'Token berhasil diperbarui.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token wajib dikirim.',
      });
    }

    await logoutUser(refreshToken);

    res.status(200).json({
      success: true,
      message: 'Logout berhasil.',
    });
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Data pengguna berhasil diambil.',
    data: {
      user: req.user,
    },
  });
};
