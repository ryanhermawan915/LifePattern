import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import db from '../config/database.js';

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../config/jwt.js';

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const createTokens = async (user, connection = db) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const decoded = verifyRefreshToken(refreshToken);
  const tokenHash = hashToken(refreshToken);

  await connection.execute(
    `INSERT INTO refresh_tokens
      (user_id, token_hash, expires_at)
     VALUES (?, ?, ?)`,
    [
      user.id,
      tokenHash,
      new Date(decoded.exp * 1000),
    ]
  );

  return { accessToken, refreshToken };
};

export const registerUser = async ({ name, email, password }) => {
  const connection = await db.getConnection();

  try {
    const [existingUsers] = await connection.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existingUsers.length > 0) {
      const error = new Error('Email sudah terdaftar.');
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await connection.execute(
      `INSERT INTO users (name, email, password)
       VALUES (?, ?, ?)`,
      [name, email, hashedPassword]
    );

    const user = {
      id: result.insertId,
      name,
      email,
      timezone: 'Asia/Jakarta',
    };

    const tokens = await createTokens(user, connection);

    return { user, ...tokens };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      error.statusCode = 409;
      error.message = 'Email sudah terdaftar.';
    }

    throw error;
  } finally {
    connection.release();
  }
};

export const loginUser = async ({ email, password }) => {
  const [users] = await db.execute(
    `SELECT id, name, email, password, timezone
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email]
  );

  if (users.length === 0) {
    const error = new Error('Email atau password salah.');
    error.statusCode = 401;
    throw error;
  }

  const user = users[0];

  const passwordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!passwordValid) {
    const error = new Error('Email atau password salah.');
    error.statusCode = 401;
    throw error;
  }

  const tokens = await createTokens(user);

  delete user.password;

  return { user, ...tokens };
};

export const refreshUserToken = async (token) => {
  let decoded;

  try {
    decoded = verifyRefreshToken(token);
  } catch {
    const error = new Error('Refresh token tidak valid atau kedaluwarsa.');
    error.statusCode = 401;
    throw error;
  }

  if (decoded.type !== 'refresh') {
    const error = new Error('Jenis token tidak valid.');
    error.statusCode = 401;
    throw error;
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const tokenHash = hashToken(token);

    const [tokens] = await connection.execute(
      `SELECT id, user_id
       FROM refresh_tokens
       WHERE token_hash = ?
         AND revoked_at IS NULL
         AND expires_at > UTC_TIMESTAMP()
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );

    if (tokens.length === 0 || tokens[0].user_id !== decoded.id) {
      const error = new Error('Refresh token tidak ditemukan atau sudah digunakan.');
      error.statusCode = 401;
      throw error;
    }

    const [users] = await connection.execute(
      `SELECT id, name, email, timezone
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [decoded.id]
    );

    if (users.length === 0) {
      const error = new Error('Pengguna tidak ditemukan.');
      error.statusCode = 401;
      throw error;
    }

    await connection.execute(
      `UPDATE refresh_tokens
       SET revoked_at = UTC_TIMESTAMP()
       WHERE id = ?`,
      [tokens[0].id]
    );

    const newTokens = await createTokens(users[0], connection);

    await connection.commit();

    return {
      user: users[0],
      ...newTokens,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const logoutUser = async (token) => {
  const tokenHash = hashToken(token);

  await db.execute(
    `UPDATE refresh_tokens
     SET revoked_at = UTC_TIMESTAMP()
     WHERE token_hash = ?
       AND revoked_at IS NULL`,
    [tokenHash]
  );
};
