import { sha256 } from '../../utils/crypto.js';
import { AppError } from '../../utils/app-error.js';
import { env } from '../../config/env.js';
import { withTransaction } from '../../db/transaction.js';
import { setRlsContext } from '../../db/rls-context.js';
import {
  activateVerifiedUser,
  createCustomerProfile,
  createUser,
  findUserByEmail,
  findUserById,
  getIdentityContext,
  updateUserLastLogin,
  updateUserPassword,
} from '../../repositories/user.repository.js';
import {
  createEmailVerificationToken,
  createPasswordResetToken as createPasswordResetTokenRow,
  createRefreshToken as createRefreshTokenRow,
  consumeEmailVerificationToken,
  consumePasswordResetToken,
  listSessionsForUser,
  findRefreshTokenByHash,
  rotateRefreshToken,
  revokeRefreshTokenFamily,
  revokeAllRefreshTokensForUser,
  revokeRefreshTokenByHash,
  revokeSessionForUser,
} from '../../repositories/token.repository.js';
import { createSellerWithStore, createTrialSubscription } from '../../repositories/seller.repository.js';
import { enqueueJob } from '../../repositories/job.repository.js';
import { writeAuditLog } from '../../repositories/audit.repository.js';
import { hashPassword, verifyPassword } from './password.service.js';
import {
  createAccessToken,
  createEmailToken,
  createPasswordResetToken,
  createRefreshToken,
  hashRefreshToken,
  verifyAccessToken,
} from './token.service.js';

const allowedRegistrationRoles = new Set(['customer', 'seller']);
const systemContext = { role: 'system' };
const dummyPasswordHash = await hashPassword('MarketWorld invalid login timing sentinel');

export async function register(input, context = {}) {
  if (!allowedRegistrationRoles.has(input.role)) {
    throw new AppError('Only customer and seller self-registration is allowed.', {
      code: 'REGISTRATION_ROLE_NOT_ALLOWED',
      statusCode: 400,
    });
  }

  return withTransaction(async (client) => {
    const email = input.email.toLowerCase();
    const existing = await findUserByEmail(client, email);

    if (existing) {
      throw new AppError('An account already exists for this email address.', {
        code: 'EMAIL_ALREADY_REGISTERED',
        statusCode: 409,
      });
    }

    const passwordHash = await hashPassword(input.password);
    const user = await createUser(client, {
      email,
      phone: input.phone,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role,
      status: 'pending_verification',
    });

    let seller = null;
    let store = null;
    let customer = null;
    let subscription = null;

    if (input.role === 'seller') {
      const sellerContext = await createSellerWithStore(client, {
        ownerUserId: user.id,
        businessName: input.businessName,
        legalName: input.legalName,
        storeName: input.storeName,
        storeSlug: input.storeSlug,
        storeDescription: input.storeDescription,
      });

      seller = sellerContext.seller;
      store = sellerContext.store;

      if (env.TRIAL_ENABLED) {
        subscription = await createTrialSubscription(client, {
          sellerId: seller.id,
          trialDays: env.TRIAL_DAYS,
          planName: env.TRIAL_PLAN_NAME,
        });
      }
    } else {
      customer = await createCustomerProfile(client, user.id);
    }

    const verification = createEmailToken();
    await createEmailVerificationToken(client, {
      userId: user.id,
      tokenHash: verification.tokenHash,
      expiresAt: verification.expiresAt,
    });

    await enqueueJob(client, {
      queue: 'email',
      jobType: 'auth.email_verification',
      sellerId: seller?.id,
      idempotencyKey: `email-verification:${user.id}`,
      payload: {
        userId: user.id,
        email: user.email,
        firstName: user.first_name,
        verificationUrl: `${env.FRONTEND_URL}/verify-email?token=${verification.token}`,
      },
    });

    await writeAuditLog(client, {
      actorUserId: user.id,
      sellerId: seller?.id,
      action: 'auth.register',
      resourceType: 'user',
      resourceId: user.id,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
      userAgent: context.userAgent,
      metadata: { role: input.role },
    });

    return sanitizeRegistrationResult({ user, seller, store, customer, subscription });
  }, systemContext);
}

export async function login(input, context = {}) {
  const result = await withTransaction(async (client) => {
    const user = await findUserByEmail(client, input.email.toLowerCase());
    const validPassword = await verifyPassword(input.password, user?.password_hash || dummyPasswordHash);

    if (!user || !validPassword) {
      await recordFailedLogin(client, user, input.email, context);
      return { invalidCredentials: true };
    }

    if (user.status === 'pending_verification' || !user.email_verified_at) {
      throw new AppError('Email verification is required before login.', {
        code: 'EMAIL_NOT_VERIFIED',
        statusCode: 403,
      });
    }

    if (user.status === 'suspended') {
      throw new AppError('This account has been suspended.', { code: 'ACCOUNT_SUSPENDED', statusCode: 403 });
    }
    if (user.status === 'banned') {
      throw new AppError('This account has been banned.', { code: 'ACCOUNT_BANNED', statusCode: 403 });
    }
    if (user.status !== 'active') {
      throw new AppError('This account has been disabled.', { code: 'ACCOUNT_DISABLED', statusCode: 403 });
    }

    const identity = await getIdentityContext(client, user.id);
    const accessToken = createAccessToken(identity);
    const refresh = createRefreshToken();

    await createRefreshTokenRow(client, {
      userId: user.id,
      tokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
      userAgent: context.userAgent,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
    });
    await updateUserLastLogin(client, user.id);
    await writeAuditLog(client, {
      actorUserId: user.id,
      sellerId: identity.sellerId,
      action: 'auth.login',
      resourceType: 'user',
      resourceId: user.id,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
      userAgent: context.userAgent,
    });

    return {
      identity,
      accessToken,
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
    };
  }, systemContext);
  if (result.invalidCredentials) {
    throw new AppError('Invalid email or password.', {
      code: 'INVALID_CREDENTIALS',
      statusCode: 401,
    });
  }
  return result;
}

export async function authenticateAccessToken(token) {
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError('Authentication token is invalid or expired.', {
      code: 'INVALID_ACCESS_TOKEN',
      statusCode: 401,
    });
  }

  return withTransaction(async (client) => {
    await setRlsContext(client, {
      userId: payload.sub,
      sellerId: payload.sellerId,
      role: payload.role,
    });
    const identity = await getIdentityContext(client, payload.sub);

    if (!identity || identity.user.status !== 'active') {
      throw new AppError('Authenticated user is not active.', {
        code: 'USER_NOT_ACTIVE',
        statusCode: 401,
      });
    }

    return identity;
  }, systemContext);
}

export async function refreshSession(refreshTokenValue, context = {}) {
  if (!refreshTokenValue) {
    throw new AppError('Refresh token is required.', {
      code: 'REFRESH_TOKEN_REQUIRED',
      statusCode: 401,
    });
  }

  const result = await withTransaction(async (client) => {
    const tokenHash = hashRefreshToken(refreshTokenValue);
    const stored = await findRefreshTokenByHash(client, tokenHash);

    if (!stored) {
      throw new AppError('Refresh token is invalid or expired.', {
        code: 'INVALID_REFRESH_TOKEN',
        statusCode: 401,
      });
    }

    if (stored.revoked_at || stored.last_used_at) {
      const identity = await getIdentityContext(client, stored.user_id);
      await revokeRefreshTokenFamily(client, stored.token_family_id);
      await revokeAllRefreshTokensForUser(client, stored.user_id);
      await writeAuditLog(client, {
        actorUserId: stored.user_id,
        sellerId: identity?.sellerId,
        action: 'auth.refresh_token_reuse_detected',
        resourceType: 'refresh_token_family',
        metadata: { familyId: stored.token_family_id },
        ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
        userAgent: context.userAgent,
      });
      await recordRefreshReuseFraud(client, stored.user_id, identity?.sellerId, context);
      return { reuseDetected: true };
    }

    if (stored.expires_at <= new Date()) {
      throw new AppError('Refresh token is invalid or expired.', {
        code: 'INVALID_REFRESH_TOKEN',
        statusCode: 401,
      });
    }

    const user = await findUserById(client, stored.user_id);
    if (!user || user.status !== 'active') {
      throw new AppError('Refresh token user is not active.', {
        code: 'USER_NOT_ACTIVE',
        statusCode: 401,
      });
    }

    const rotated = await rotateRefreshToken(client, stored.id);
    if (!rotated) {
      await revokeRefreshTokenFamily(client, stored.token_family_id);
      await revokeAllRefreshTokensForUser(client, stored.user_id);
      const identity = await getIdentityContext(client, stored.user_id);
      await writeAuditLog(client, {
        actorUserId: stored.user_id,
        sellerId: identity?.sellerId,
        action: 'auth.refresh_token_reuse_detected',
        resourceType: 'refresh_token_family',
        metadata: { familyId: stored.token_family_id },
        ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
        userAgent: context.userAgent,
      });
      await recordRefreshReuseFraud(client, stored.user_id, identity?.sellerId, context);
      return { reuseDetected: true };
    }

    const identity = await getIdentityContext(client, user.id);
    const accessToken = createAccessToken(identity);
    const refresh = createRefreshToken();

    await createRefreshTokenRow(client, {
      userId: user.id,
      tokenFamilyId: stored.token_family_id,
      tokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
      userAgent: context.userAgent,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
    });

    return {
      identity,
      accessToken,
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
    };
  }, systemContext);

  if (result.reuseDetected) {
    throw new AppError('This session has expired. Sign in again.', {
      code: 'REFRESH_TOKEN_REUSE_DETECTED',
      statusCode: 401,
    });
  }
  return result;
}

export async function logout(refreshTokenValue) {
  if (!refreshTokenValue) {
    return;
  }

  await withTransaction(async (client) => {
    await revokeRefreshTokenByHash(client, hashRefreshToken(refreshTokenValue));
  }, systemContext);
}

export async function verifyEmail(token) {
  return withTransaction(async (client) => {
    const consumed = await consumeEmailVerificationToken(client, sha256(token));
    if (!consumed) {
      throw new AppError('Verification token is invalid or expired.', {
        code: 'INVALID_EMAIL_VERIFICATION_TOKEN',
        statusCode: 400,
      });
    }

    const user = await activateVerifiedUser(client, consumed.user_id);
    await writeAuditLog(client, {
      actorUserId: user.id,
      action: 'auth.email_verified',
      resourceType: 'user',
      resourceId: user.id,
    });

    return sanitizeUser(user);
  }, systemContext);
}

export async function requestPasswordReset(email, context = {}) {
  await withTransaction(async (client) => {
    const user = await findUserByEmail(client, email.toLowerCase());
    if (!user) {
      return;
    }

    const reset = createPasswordResetToken();
    await createPasswordResetTokenRow(client, {
      userId: user.id,
      tokenHash: reset.tokenHash,
      expiresAt: reset.expiresAt,
    });

    const identity = await getIdentityContext(client, user.id);

    await enqueueJob(client, {
      queue: 'email',
      jobType: 'auth.password_reset',
      sellerId: identity?.sellerId || null,
      idempotencyKey: `password-reset:${user.id}:${reset.tokenHash}`,
      payload: {
        userId: user.id,
        email: user.email,
        resetUrl: `${env.FRONTEND_URL}/reset-password?token=${reset.token}`,
      },
    });

    await writeAuditLog(client, {
      actorUserId: user.id,
      action: 'auth.password_reset_requested',
      resourceType: 'user',
      resourceId: user.id,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
      userAgent: context.userAgent,
    });
  }, systemContext);
}

export async function resetPassword(input, context = {}) {
  await withTransaction(async (client) => {
    const consumed = await consumePasswordResetToken(client, sha256(input.token));

    if (!consumed) {
      throw new AppError('Password reset token is invalid or expired.', {
        code: 'INVALID_PASSWORD_RESET_TOKEN',
        statusCode: 400,
      });
    }

    const passwordHash = await hashPassword(input.password);
    await updateUserPassword(client, consumed.user_id, passwordHash);
    await revokeAllRefreshTokensForUser(client, consumed.user_id);
    await writeAuditLog(client, {
      actorUserId: consumed.user_id,
      action: 'auth.password_reset_completed',
      resourceType: 'user',
      resourceId: consumed.user_id,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
      userAgent: context.userAgent,
    });
  }, systemContext);
}

export async function changePassword(userId, input, context = {}) {
  await withTransaction(async (client) => {
    const user = await findUserById(client, userId);
    if (!user || !(await verifyPassword(input.currentPassword, user.password_hash))) {
      throw new AppError('Current password is incorrect.', {
        code: 'INVALID_CURRENT_PASSWORD',
        statusCode: 400,
      });
    }

    await updateUserPassword(client, userId, await hashPassword(input.newPassword));
    await revokeAllRefreshTokensForUser(client, userId);
    await writeAuditLog(client, {
      actorUserId: userId,
      action: 'auth.password_changed',
      resourceType: 'user',
      resourceId: userId,
      ipHash: context.ipAddress ? sha256(context.ipAddress) : null,
      userAgent: context.userAgent,
    });
  }, context.dbContext || systemContext);
}

export async function listUserSessions(userId, identity) {
  return withTransaction(async (client) => listSessionsForUser(client, userId), identity);
}

export async function revokeUserSession(userId, tokenId, identity) {
  return withTransaction(async (client) => {
    const revoked = await revokeSessionForUser(client, userId, tokenId);
    if (!revoked) {
      throw new AppError('Session was not found.', {
        code: 'SESSION_NOT_FOUND',
        statusCode: 404,
      });
    }
  }, identity);
}

async function recordFailedLogin(client, user, email, context) {
  const ipHash = context.ipAddress ? sha256(context.ipAddress) : null;
  if (user) {
    await client.query(
      `INSERT INTO fraud_events (user_id, seller_id, event_type, risk_score, ip_hash, device_hash, metadata)
       VALUES ($1, NULL, 'failed_login', 15, $2, NULL, $3)`,
      [user.id, ipHash, JSON.stringify({ userAgent: context.userAgent || null })],
    );
    return;
  }

  await client.query(
    `INSERT INTO login_attempt_aggregates (ip_hash, email_hash)
     VALUES (COALESCE($1, 'unknown'), $2)
     ON CONFLICT (attempt_day, ip_hash, email_hash)
     DO UPDATE SET attempts = LEAST(login_attempt_aggregates.attempts + 1, 100), updated_at = now()`,
    [ipHash, sha256(email.toLowerCase())],
  );
}

async function recordRefreshReuseFraud(client, userId, sellerId, context) {
  await client.query(
    `INSERT INTO fraud_events (user_id, seller_id, event_type, risk_score, ip_hash, metadata)
     VALUES ($1, $2, 'refresh_token_reuse', 90, $3, $4)`,
    [userId, sellerId || null, context.ipAddress ? sha256(context.ipAddress) : null,
      JSON.stringify({ userAgent: context.userAgent || null })],
  );
}

function sanitizeRegistrationResult(result) {
  return {
    user: sanitizeUser(result.user),
    seller: result.seller || null,
    store: result.store || null,
    customer: result.customer || null,
    subscription: result.subscription || null,
  };
}

export function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    firstName: user.first_name ?? user.firstName,
    lastName: user.last_name ?? user.lastName,
    role: user.role,
    status: user.status,
    emailVerifiedAt: user.email_verified_at ?? user.emailVerifiedAt,
    lastLoginAt: user.last_login_at ?? user.lastLoginAt,
    createdAt: user.created_at ?? user.createdAt,
    updatedAt: user.updated_at ?? user.updatedAt,
  };
}
