import pg from 'pg';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

const { Pool } = pg;
let pool;

export function getPool() {
  if (!env.DATABASE_URL) {
    throw new AppError('Database is not configured.', {
      code: 'DATABASE_NOT_CONFIGURED',
      statusCode: 503,
    });
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.DATABASE_SSL
        ? { rejectUnauthorized: true, ...(env.DATABASE_SSL_CA ? { ca: env.DATABASE_SSL_CA } : {}) }
        : undefined,
      application_name: `${env.APP_NAME}-api`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    });
  }

  return pool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
