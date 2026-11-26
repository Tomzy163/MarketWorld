import { logger } from '../../config/logger.js';
import { env } from '../../config/env.js';
import { withTransaction } from '../../db/transaction.js';
import { sendEmail } from '../../integrations/email/email.client.js';

const systemContext = { role: 'system' };
const maxAttempts = 8;
let stopping = false;
let workerPromise;

export function startEmailWorker() {
  if (workerPromise) return stopEmailWorker;
  stopping = false;
  workerPromise = runLoop();
  return stopEmailWorker;
}

export async function stopEmailWorker() {
  stopping = true;
  await workerPromise;
  workerPromise = undefined;
}

async function runLoop() {
  while (!stopping) {
    try {
      const job = await claimEmailJob();
      if (!job) {
        await delay(1000);
        continue;
      }
      await processEmailJob(job);
    } catch (error) {
      logger.error({ err: error }, 'Email worker iteration failed');
      await delay(1500);
    }
  }
}

export async function processEmailJob(job) {
  try {
    const message = createMessage(job);
    await sendEmail({ ...message, idempotencyKey: `job-${job.id}` });
    await updateEmailJob(job.id, 'completed', null);
    logger.info({ jobId: job.id, jobType: job.job_type, sellerId: job.seller_id }, 'Email job delivered');
  } catch (error) {
    const terminal = job.attempts >= maxAttempts;
    const delaySeconds = Math.min(3600, 15 * (2 ** Math.max(job.attempts - 1, 0)));
    await updateEmailJob(job.id, terminal ? 'failed' : 'queued', error.code || 'EMAIL_DELIVERY_FAILED', delaySeconds);
    logger.warn({ jobId: job.id, jobType: job.job_type, terminal }, 'Email job delivery failed');
  }
}

async function claimEmailJob() {
  return withTransaction(async (client) => {
    await client.query(`
      UPDATE background_jobs
      SET status = CASE WHEN attempts >= $1 THEN 'failed' ELSE 'queued' END,
          processed_at = CASE WHEN attempts >= $1 THEN now() ELSE NULL END,
          available_at = CASE WHEN attempts >= $1 THEN available_at ELSE now() END,
          last_error = 'WORKER_RESTARTED'
      WHERE queue = 'email' AND status = 'processing' AND updated_at < now() - interval '15 minutes'
    `, [maxAttempts]);
    const result = await client.query(`
      WITH next_job AS (
        SELECT id FROM background_jobs
        WHERE queue = 'email' AND status = 'queued' AND available_at <= now()
        ORDER BY available_at, created_at
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      )
      UPDATE background_jobs AS jobs
      SET status = 'processing', attempts = jobs.attempts + 1
      FROM next_job
      WHERE jobs.id = next_job.id
      RETURNING jobs.id, jobs.job_type, jobs.seller_id, jobs.payload, jobs.attempts
    `);
    return result.rows[0] || null;
  }, systemContext);
}

async function updateEmailJob(jobId, status, errorCode, retrySeconds = 0) {
  await withTransaction(async (client) => {
    await client.query(
      `UPDATE background_jobs
       SET status = $2,
           processed_at = CASE WHEN $2 IN ('completed', 'failed') THEN now() ELSE NULL END,
           available_at = CASE WHEN $2 = 'queued' THEN now() + ($4::text || ' seconds')::interval ELSE available_at END,
           last_error = $3
       WHERE id = $1 AND queue = 'email' AND status = 'processing'`,
      [jobId, status, errorCode, retrySeconds],
    );
  }, systemContext);
}

function createMessage(job) {
  const payload = job.payload || {};
  if (!payload.email || !payload.userId) throw new Error('Email job is missing its user or recipient.');
  if (job.job_type === 'auth.email_verification') {
    return {
      to: payload.email,
      subject: 'Verify your MarketWorld email',
      text: `Hello ${payload.firstName || ''}, verify your email: ${payload.verificationUrl}`,
      html: `<p>Hello ${escapeHtml(payload.firstName || '')},</p><p><a href="${escapeAttribute(payload.verificationUrl)}">Verify your email</a></p>`,
    };
  }
  if (job.job_type === 'auth.password_reset') {
    return {
      to: payload.email,
      subject: 'Reset your MarketWorld password',
      text: `Reset your password: ${payload.resetUrl}`,
      html: `<p><a href="${escapeAttribute(payload.resetUrl)}">Reset your password</a></p>`,
    };
  }
  throw new Error(`Unsupported email job type: ${job.job_type}`);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function escapeAttribute(value) {
  const safe = String(value || '');
  if (!safe.startsWith(`${env.FRONTEND_URL}/`)) throw new Error('Email job URL is outside the configured frontend origin.');
  return escapeHtml(safe);
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
