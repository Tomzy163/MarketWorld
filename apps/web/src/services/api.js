import { appConfig } from '../app/config.js';

const friendlyMessages = {
  INVALID_CREDENTIALS: 'The email address or password is incorrect.',
  EMAIL_NOT_VERIFIED: 'Verify your email address before signing in.',
  EMAIL_ALREADY_REGISTERED: 'An account already exists for this email address.',
  REGISTRATION_ROLE_NOT_ALLOWED: 'Choose a customer or seller account to continue.',
  INVALID_EMAIL_VERIFICATION_TOKEN: 'This verification link is invalid or has expired.',
  INVALID_PASSWORD_RESET_TOKEN: 'This password reset link is invalid or has expired.',
  INVALID_CURRENT_PASSWORD: 'The current password you entered is incorrect.',
  SESSION_NOT_FOUND: 'That session could not be found.',
  AUTHENTICATION_REQUIRED: 'Sign in to continue.',
  INVALID_ACCESS_TOKEN: 'Your session has expired. Sign in again to continue.',
  USER_NOT_ACTIVE: 'This account is not currently available.',
  ROLE_FORBIDDEN: 'You do not have access to this page.',
};

const emptySession = {
  getAccessToken: () => null,
  refreshAccessToken: async () => null,
  onAuthFailure: () => {},
};

let apiSession = emptySession;
let refreshPromise = null;

export class ApiError extends Error {
  constructor(message, status, code, requestId = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export function configureApiSession(session) {
  apiSession = { ...emptySession, ...session };
}

function friendlyMessage(code, status) {
  if (friendlyMessages[code]) return friendlyMessages[code];
  if (status === 400) return 'Check the information you entered and try again.';
  if (status === 401) return 'Your session has expired. Sign in again to continue.';
  if (status === 403) return 'You do not have access to this page.';
  if (status === 404) return 'The requested information could not be found.';
  if (status === 503) return 'The service is temporarily unavailable. Please try again shortly.';
  if (status >= 500) return 'Something went wrong. Please try again in a moment.';
  return 'We could not complete your request. Please try again.';
}

function createHeaders(headers, requestId, body, skipAuthHeader, accessToken) {
  const result = {
    Accept: 'application/json',
    'X-Request-ID': requestId,
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  };

  if (skipAuthHeader) {
    delete result.Authorization;
    delete result.authorization;
  } else if (accessToken) {
    result.Authorization = `Bearer ${accessToken}`;
  }
  return result;
}

async function fetchRequest(path, { method, headers, body, fetchOptions, requestId, skipAuthHeader, accessToken }) {
  try {
    return await fetch(`${appConfig.apiBaseUrl}${path}`, {
      ...fetchOptions,
      method,
      credentials: 'include',
      headers: createHeaders(headers, requestId, body, skipAuthHeader, accessToken),
      body,
    });
  } catch {
    throw new ApiError('We could not reach the service. Check your connection and try again.', 0, 'NETWORK_UNAVAILABLE', requestId);
  }
}

async function refreshAccessToken() {
  if (!refreshPromise) refreshPromise = Promise.resolve().then(() => apiSession.refreshAccessToken());
  const pendingRefresh = refreshPromise;
  try {
    return await pendingRefresh;
  } finally {
    if (refreshPromise === pendingRefresh) refreshPromise = null;
  }
}

async function readResult(response, requestId) {
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    const code = payload?.error?.code || 'REQUEST_FAILED';
    const message = payload?.error?.message || friendlyMessage(code, response.status);
    throw new ApiError(message, response.status, code, payload?.requestId || requestId);
  }
  return payload.data;
}

async function notifyAuthFailure() {
  try {
    await apiSession.onAuthFailure();
  } catch {
    // Session cleanup is best effort; the original request error remains the user-facing result.
  }
}

export async function request(path, options = {}) {
  const {
    method = 'GET',
    headers = {},
    body,
    skipAuthHeader = false,
    skipAuthRefresh = false,
    ...fetchOptions
  } = options;
  const requestId = crypto.randomUUID();
  const requestOptions = { method, headers, body, fetchOptions, requestId, skipAuthHeader };
  let response = await fetchRequest(path, { ...requestOptions, accessToken: apiSession.getAccessToken() });

  if (response.status === 401 && !skipAuthRefresh) {
    let refreshedToken = null;
    try {
      refreshedToken = await refreshAccessToken();
    } catch {
      await notifyAuthFailure();
      return readResult(response, requestId);
    }

    if (!refreshedToken) {
      await notifyAuthFailure();
      return readResult(response, requestId);
    }

    response = await fetchRequest(path, { ...requestOptions, accessToken: refreshedToken });
    if (response.status === 401) await notifyAuthFailure();
  }

  return readResult(response, requestId);
}

export function getHealth() {
  return request('/health', { skipAuthHeader: true, skipAuthRefresh: true });
}
