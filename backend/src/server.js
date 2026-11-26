import http from 'node:http';
import { createApp } from './app.js';
import { env, assertProductionConfig, assertRuntimeSecrets } from './config/env.js';
import { logger } from './config/logger.js';
import { registerSocketServer } from './sockets/index.js';
import { closePool } from './db/pool.js';
import { startEmailWorker, stopEmailWorker } from './jobs/workers/email.worker.js';

assertProductionConfig();
assertRuntimeSecrets();

const app = createApp();
const server = http.createServer(app);

const io = registerSocketServer(server);
if (env.DATABASE_URL) startEmailWorker();

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    process.stderr.write(`Port ${env.PORT} is already in use. Stop the existing process or choose another PORT.\n`);
  } else {
    process.stderr.write(`Server could not start on port ${env.PORT}. Check the runtime configuration.\n`);
  }
  process.exitCode = 1;
});

server.listen(env.PORT, env.HOST, () => {
  logger.info({ app: env.APP_NAME, port: env.PORT }, 'API listening');
});

let shuttingDown = false;
let forcedExit;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');
  forcedExit = setTimeout(() => {
    logger.error({ signal }, 'Shutdown timed out; forcing exit');
    process.exit(1);
  }, 15000).unref();
  try {
    server.close();
    await new Promise((resolve) => io.close(resolve));
    await stopEmailWorker();
    await closePool();
    clearTimeout(forcedExit);
    process.exitCode = 0;
  } catch (error) {
    logger.error({ err: error, signal }, 'Shutdown failed');
    process.exitCode = 1;
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
  void shutdown('unhandledRejection');
});
process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  void shutdown('uncaughtException');
});
