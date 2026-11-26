import { request } from './api.js';

export const authService = {
  login(input) {
    return request('/auth/login', { method: 'POST', body: JSON.stringify(input), skipAuthHeader: true, skipAuthRefresh: true });
  },
  register(input) {
    return request('/auth/register', { method: 'POST', body: JSON.stringify(input), skipAuthHeader: true, skipAuthRefresh: true });
  },
  refresh() {
    return request('/auth/refresh', { method: 'POST', skipAuthHeader: true, skipAuthRefresh: true });
  },
  logout() {
    return request('/auth/logout', { method: 'POST', skipAuthHeader: true, skipAuthRefresh: true });
  },
  forgotPassword(email) {
    return request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }), skipAuthHeader: true, skipAuthRefresh: true });
  },
  resetPassword(input) {
    return request('/auth/reset-password', { method: 'POST', body: JSON.stringify(input), skipAuthHeader: true, skipAuthRefresh: true });
  },
  verifyEmail(token) {
    const query = new URLSearchParams({ token });
    return request(`/auth/verify-email?${query.toString()}`, { skipAuthHeader: true, skipAuthRefresh: true });
  },
};
