import { Router } from 'express';
import { env } from '../config/env.js';
import { apiRateLimit } from '../middleware/rate-limits.js';
import { authRouter } from './auth.routes.js';
import { healthRouter } from './health.routes.js';
import { userRouter } from './user.routes.js';
import { paystackWebhookController } from '../controllers/paystack-webhook.controller.js';
import { paymentRateLimit } from '../middleware/rate-limits.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/health', healthRouter);
apiRouter.post('/webhooks/paystack', paymentRateLimit, paystackWebhookController);

export const systemRouter = Router();

systemRouter.get('/', (_request, response) => {
  response.json({ name: env.APP_NAME, status: 'ok' });
});
systemRouter.use('/health', healthRouter);

export function registerRoutes(app) {
  app.use(systemRouter);
  app.use(env.API_PREFIX, apiRateLimit, apiRouter);
}
