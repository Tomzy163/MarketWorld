import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/http.js';
import { AppError } from '../utils/app-error.js';
import { createClient } from 'redis';

export const healthController = asyncHandler(async (_request, response) => {
  return ok(response, {
    status: 'ok',
    service: `${env.APP_NAME}-api`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  });
});

export const liveController = asyncHandler(async (_request, response) => {
  return ok(response, {
    status: 'live',
    uptimeSeconds: Math.round(process.uptime()),
    memory: {
      rss: process.memoryUsage().rss,
      heapUsed: process.memoryUsage().heapUsed,
    },
  });
});

export const readyController = asyncHandler(async (_request, response) => {
  try {
    await query('SELECT 1 AS ok');
    if (env.REDIS_URL) {
      const client = createClient({ url: env.REDIS_URL, socket: { connectTimeout: 2000, reconnectStrategy: false } });
      client.on('error', () => {});
      let connected = false;
      try {
        await client.connect();
        await client.ping();
        connected = true;
      } finally {
        if (connected) await client.quit();
        else client.destroy();
      }
    }
  } catch {
    throw new AppError('Service dependency is unavailable.', {
      code: 'DEPENDENCY_UNAVAILABLE',
      statusCode: 503,
    });
  }

  return ok(response, {
    status: 'ready',
    dependencies: {
      database: 'ok',
      ...(env.REDIS_URL ? { redis: 'ok' } : {}),
    },
  });
});
