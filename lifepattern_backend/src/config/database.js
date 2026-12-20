import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create MySQL connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
});

// Test database connection
export const testDatabaseConnection = async () => {
  let connection;

  try {
    connection = await db.getConnection();

    console.log('Database MySQL berhasil terhubung!');
  } catch (error) {
    console.error('Koneksi database gagal:', error.message);
    throw error;
  } finally {
    connection?.release();
  }
};

// Export database pool
export default db;
