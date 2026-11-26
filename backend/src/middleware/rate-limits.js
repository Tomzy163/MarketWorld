import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createRateLimit(limit, message) {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (request, response) => {
      const retryAfterSeconds = Math.ceil(env.RATE_LIMIT_WINDOW_MS / 1000);
      response.setHeader('Retry-After', String(retryAfterSeconds));
      response.status(429).json({
        success: false,
        error: { code: 'RATE_LIMITED', message },
        requestId: request.id,
      });
    },
  });
}

export const apiRateLimit = createRateLimit(env.RATE_LIMIT_MAX, 'Too many requests. Try again later.');
export const authRateLimit = createRateLimit(
  env.AUTH_RATE_LIMIT_MAX,
  'Too many authentication attempts. Try again later.',
);
export const paymentRateLimit = createRateLimit(
  env.PAYMENT_RATE_LIMIT_MAX,
  'Too many payment requests. Try again later.',
);
