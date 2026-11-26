import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import express from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

export function applySecurityMiddleware(app) {
  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'no-referrer' },
  }));
  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        if (!origin || env.CORS_ALLOWED_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(
            new AppError('Request origin is not allowed.', {
            code: 'CORS_ORIGIN_DENIED',
            statusCode: 403,
          }),
        );
      },
    }),
  );
  app.use(express.json({
    limit: env.JSON_BODY_LIMIT,
    verify(request, _response, buffer) {
      if (request.originalUrl.split('?')[0] === `${env.API_PREFIX}/webhooks/paystack`) {
        request.rawBody = Buffer.from(buffer);
      }
    },
  }));
  app.use(express.urlencoded({ extended: false, limit: env.JSON_BODY_LIMIT }));
  app.use(cookieParser());
}
