import express from 'express';
import { registerRoutes } from './routes/index.js';
import { applySecurityMiddleware } from './middleware/security.js';
import { requestId } from './middleware/request-id.js';
import { httpLogger } from './config/logger.js';
import { notFound } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import { assertProductionConfig } from './config/env.js';

export function createApp() {
  assertProductionConfig();
  const app = express();

  app.use(requestId);
  applySecurityMiddleware(app);
  app.use(httpLogger);
  registerRoutes(app);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
