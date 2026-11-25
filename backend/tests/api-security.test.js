import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createRequire } from 'node:module';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_ACCESS_SECRET = 'test-only-access-secret-with-at-least-32-chars';
process.env.BCRYPT_ROUNDS = '10';
process.env.CORS_ALLOWED_ORIGINS = 'http://localhost:5173';
process.env.REDIS_URL = '';

const require = createRequire(import.meta.url);
const { Pool } = require('pg');
let mode = 'health';
let currentUser = null;
let storedRefresh = null;
const statements = [];

const poolConnectionMock = mock.method(Pool.prototype, 'connect', async () => ({
  query: async (sql, params = []) => runQuery(sql, params),
  release() {},
}));
const poolQueryMock = mock.method(Pool.prototype, 'query', async (sql, params = []) => runQuery(sql, params));

const { createApp } = await import('../src/app.js');
const app = createApp();

test('GET /api/v1/health returns the documented success envelope', async () => {
  const response = await request(app).get('/api/v1/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, 'ok');
  assert.equal(typeof response.body.requestId, 'string');
});

test('unknown routes return the standard not-found envelope', async () => {
  const response = await request(app).get('/api/v1/no-such-route');
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'RESOURCE_NOT_FOUND');
  assert.equal(typeof response.body.error.message, 'string');
  assert.equal(typeof response.body.requestId, 'string');
});

test('CORS rejects a disallowed origin with the standard error envelope', async () => {
  const response = await request(app).get('/api/v1/health').set('Origin', 'https://not-allowed.example');
  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'CORS_ORIGIN_DENIED');
  assert.equal(response.body.success, false);
});

test('unsafe incoming request IDs are replaced with a safe generated ID', async () => {
  const response = await request(app).get('/api/v1/health').set('x-request-id', 'bad request id');
  assert.match(response.headers['x-request-id'], /^[A-Za-z0-9._-]{8,64}$/);
  assert.notEqual(response.headers['x-request-id'], 'bad request id');
});

test('readiness returns 503 with an error envelope while the database is unavailable', async () => {
  mode = 'db-down';
  const response = await request(app).get('/api/v1/health/ready');
  assert.equal(response.status, 503);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'DEPENDENCY_UNAVAILABLE');
  mode = 'health';
});

test('login succeeds for a verified active account', async () => {
  mode = 'login';
  currentUser = await makeUser({ status: 'active', email_verified_at: new Date() });
  const response = await request(app).post('/api/v1/auth/login').send({ email: currentUser.email, password: 'StrongPassword123' });
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.ok(response.body.data.accessToken);
  assert.match(response.headers['set-cookie'][0], /HttpOnly/i);
});

test('login records unknown-account failures and returns generic credentials error', async () => {
  mode = 'login';
  currentUser = null;
  statements.length = 0;
  const response = await request(app).post('/api/v1/auth/login').send({ email: 'missing@example.test', password: 'StrongPassword123' });
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'INVALID_CREDENTIALS');
  assert.ok(statements.some((sql) => sql.includes('INSERT INTO login_attempt_aggregates')));
  assert.ok(statements.includes('COMMIT'));
});

test('login returns distinct codes for unverified, suspended, and banned accounts', async () => {
  mode = 'login';
  currentUser = await makeUser({ status: 'pending_verification', email_verified_at: null });
  const pending = await request(app).post('/api/v1/auth/login').send({ email: currentUser.email, password: 'StrongPassword123' });
  assert.equal(pending.status, 403);
  assert.equal(pending.body.error.code, 'EMAIL_NOT_VERIFIED');

  currentUser = await makeUser({ status: 'suspended', email_verified_at: new Date() });
  const suspended = await request(app).post('/api/v1/auth/login').send({ email: currentUser.email, password: 'StrongPassword123' });
  assert.equal(suspended.status, 403);
  assert.equal(suspended.body.error.code, 'ACCOUNT_SUSPENDED');

  currentUser = await makeUser({ status: 'banned', email_verified_at: new Date() });
  const banned = await request(app).post('/api/v1/auth/login').send({ email: currentUser.email, password: 'StrongPassword123' });
  assert.equal(banned.status, 403);
  assert.equal(banned.body.error.code, 'ACCOUNT_BANNED');
});

test('refresh token reuse commits family revocation and audit/fraud records', async () => {
  mode = 'refresh-reuse';
  storedRefresh = {
    id: 'refresh-id',
    user_id: 'user-id',
    expires_at: new Date(Date.now() + 60000),
    revoked_at: new Date(),
    last_used_at: new Date(),
    token_family_id: 'family-id',
  };
  statements.length = 0;
  const response = await request(app).post('/api/v1/auth/refresh').set('Cookie', 'mw_refresh=opaque-refresh-token-value');
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'REFRESH_TOKEN_REUSE_DETECTED');
  assert.ok(statements.some((sql) => sql.includes('token_family_id =')));
  assert.ok(statements.some((sql) => sql.includes('INSERT INTO audit_logs')));
  assert.ok(statements.some((sql) => sql.includes("'refresh_token_reuse'")));
  assert.ok(statements.includes('COMMIT'));
});

test.after(() => {
  poolConnectionMock.mock.restore();
  poolQueryMock.mock.restore();
});

async function makeUser(overrides = {}) {
  const bcrypt = await import('bcrypt');
  return {
    id: 'user-id',
    email: 'user@example.test',
    phone: null,
    password_hash: await bcrypt.hash('StrongPassword123', 10),
    first_name: 'Test',
    last_name: 'User',
    role: 'customer',
    status: 'active',
    email_verified_at: new Date(),
    last_login_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

async function runQuery(sql, params) {
  const normalized = sql.replace(/\s+/g, ' ').trim();
  statements.push(normalized);
  if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(normalized)) return { rows: [], rowCount: 0 };
  if (normalized.startsWith('SELECT set_config')) return { rows: [], rowCount: 1 };
  if (normalized === 'SELECT 1 AS ok' && mode === 'db-down') throw new Error('database offline');
  if (normalized === 'SELECT 1 AS ok') return { rows: [{ ok: 1 }], rowCount: 1 };
  if (normalized.includes('FROM refresh_tokens WHERE token_hash')) return { rows: storedRefresh ? [storedRefresh] : [], rowCount: storedRefresh ? 1 : 0 };
  if (normalized.includes('FROM users u')) return { rows: [identityRow()], rowCount: 1 };
  if (normalized.includes('FROM users WHERE email')) return { rows: currentUser ? [currentUser] : [], rowCount: currentUser ? 1 : 0 };
  if (normalized.includes('FROM users WHERE id')) return { rows: currentUser ? [currentUser] : [], rowCount: currentUser ? 1 : 0 };
  if (normalized.includes('INSERT INTO refresh_tokens')) return { rows: [{ id: 'new-refresh-id', user_id: params[0], expires_at: params[2] }], rowCount: 1 };
  if (normalized.includes('UPDATE refresh_tokens')) return { rows: [], rowCount: 1 };
  if (normalized.includes('INSERT INTO login_attempt_aggregates')) return { rows: [], rowCount: 1 };
  if (normalized.includes('INSERT INTO fraud_events') || normalized.includes('INSERT INTO audit_logs')) return { rows: [], rowCount: 1 };
  if (normalized.includes('UPDATE users SET last_login_at')) return { rows: [], rowCount: 1 };
  throw new Error(`Unexpected test query: ${normalized}`);
}

function identityRow() {
  return {
    id: currentUser?.id || 'user-id',
    email: currentUser?.email || 'user@example.test',
    phone: null,
    first_name: 'Test',
    last_name: 'User',
    role: 'customer',
    status: 'active',
    email_verified_at: new Date(),
    seller_id: null,
    customer_id: null,
    agent_seller_id: null,
  };
}
