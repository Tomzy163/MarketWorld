import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import nodemailer from 'nodemailer';

export function assertEmailConfigured() {
  const hasSmtp = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.EMAIL_FROM;
  const hasSendGrid = env.SENDGRID_API_KEY && env.EMAIL_FROM;

  if (!hasSmtp && !hasSendGrid) {
    throw new AppError('Email delivery is not configured.', {
      code: 'EMAIL_NOT_CONFIGURED',
      statusCode: 503,
    });
  }
}

export async function sendEmail({ to, subject, text, html, idempotencyKey }) {
  assertEmailConfigured();
  if (!to || !env.EMAIL_FROM) {
    throw new AppError('Email recipient or sender is missing.', { code: 'EMAIL_ADDRESS_MISSING', statusCode: 500 });
  }

  if (env.SENDGRID_API_KEY) {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }], custom_args: { idempotencyKey } }],
        from: { email: env.EMAIL_FROM },
        subject,
        content: [{ type: 'text/plain', value: text }, ...(html ? [{ type: 'text/html', value: html }] : [])],
      }),
    });
    if (response.status !== 202) {
      throw new AppError('Email provider rejected the message.', { code: 'EMAIL_DELIVERY_FAILED', statusCode: 502 });
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
      messageId: `<${idempotencyKey}@marketworld.local>`,
    });
  } finally {
    transporter.close();
  }
}
