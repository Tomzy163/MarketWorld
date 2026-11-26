import { request } from './api.js';

export const userService = {
  profile() {
    return request('/users/me');
  },
  updateProfile(input) {
    return request('/users/me', { method: 'PATCH', body: JSON.stringify(input) });
  },
  changePassword(input) {
    return request('/users/me/password', { method: 'PATCH', body: JSON.stringify(input) });
  },
  sessions() {
    return request('/users/me/sessions');
  },
  revokeSession(sessionId) {
    return request(`/users/me/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
  },
};
