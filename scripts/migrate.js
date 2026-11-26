import { readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import dotenv from 'dotenv';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
dotenv.config({ path: resolve(root, '.env') });
dotenv.config({ path: resolve(root, 'backend', '.env'), override: true });

const migrationsDir = resolve(root, 'database/migrations');
if (!existsSync(migrationsDir)) {
  throw new Error(`Migrations directory is missing: ${migrationsDir}`);
}

const files = readdirSync(migrationsDir)
  .filter((file) => file.endsWith('.sql'))
  .sort((a, b) => a.localeCompare(b));

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required to run migrations.');
}

const require = createRequire(resolve(root, 'backend/package.json'));
const pg = require('pg');
const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true'
    ? {
        rejectUnauthorized: true,
        ...(process.env.DATABASE_SSL_CA ? { ca: process.env.DATABASE_SSL_CA } : {}),
      }
    : undefined,
});

const lockClient = await pool.connect();
try {
  await lockClient.query('SELECT pg_advisory_lock($1)', [724190261]);
  await lockClient.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  for (const file of files) {
    const applied = await lockClient.query('SELECT 1 FROM schema_migrations WHERE id = $1', [file]);
    if (applied.rowCount > 0) continue;

    const sql = await readFile(resolve(migrationsDir, file), 'utf8');
    await lockClient.query('BEGIN');
    try {
      await lockClient.query(sql);
      await lockClient.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
      await lockClient.query('COMMIT');
      process.stdout.write(`Applied ${file}\n`);
    } catch (error) {
      await lockClient.query('ROLLBACK');
      throw error;
    }
  }
} finally {
  try {
    await lockClient.query('SELECT pg_advisory_unlock($1)', [724190261]);
  } finally {
    lockClient.release();
    await pool.end();
  }
}
