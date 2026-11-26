import { withTransaction } from '../db/transaction.js';
import { enqueueJob } from '../repositories/job.repository.js';
import { verifyPaystackSignature } from '../integrations/payments/paystack.client.js';
import { AppError } from '../utils/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';
import { sha256 } from '../utils/crypto.js';
import { ok } from '../utils/http.js';

export const paystackWebhookController = asyncHandler(async (request, response) => {
  if (!Buffer.isBuffer(request.rawBody) || !verifyPaystackSignature(request.rawBody, request.get('x-paystack-signature'))) {
    throw new AppError('Paystack signature is invalid.', { code: 'PAYSTACK_SIGNATURE_INVALID', statusCode: 401 });
  }

  const payload = request.body;
  const reference = payload?.data?.reference;
  const eventType = payload?.event;
  if (typeof eventType !== 'string' || !eventType || typeof payload?.data !== 'object') {
    throw new AppError('Paystack event payload is invalid.', { code: 'PAYSTACK_EVENT_INVALID', statusCode: 400 });
  }

  const payloadHash = sha256(request.rawBody);
  const eventId = payload.id != null
    ? String(payload.id)
    : `${eventType}:${reference || payloadHash}`;
  const result = await withTransaction(async (client) => {
    const inserted = await client.query(
      `INSERT INTO payment_events (provider, event_id, signature_verified, payload_hash, status)
       VALUES ('paystack', $1, true, $2, 'received')
       ON CONFLICT (event_id) DO NOTHING
       RETURNING event_id`,
      [eventId, payloadHash],
    );
    if (inserted.rowCount === 0) return { duplicate: true };

    await enqueueJob(client, {
      queue: 'payments',
      jobType: 'payments.paystack_event',
      sellerId: null,
      idempotencyKey: `paystack:${eventId}`,
      payload: {
        eventId,
        eventType,
        reference: typeof reference === 'string' ? reference : null,
        status: payload.data.status || null,
        amount: Number.isFinite(payload.data.amount) ? payload.data.amount : null,
        currency: typeof payload.data.currency === 'string' ? payload.data.currency : null,
        transactionId: payload.data.id != null ? String(payload.data.id) : null,
      },
    });
    return { duplicate: false };
  }, { role: 'system' });

  return ok(response, result, result.duplicate ? 'Paystack event was already received.' : 'Paystack event received.');
});
