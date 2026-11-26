import { defineStore } from 'pinia';
import { authService } from '../services/auth.service.js';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    sellerId: null,
    customerId: null,
    accessToken: null,
    initialized: false,
    loading: false,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.accessToken && state.user),
  },
  actions: {
    async login(credentials) {
      this.loading = true;
      try {
        const data = await authService.login(credentials);
        this.setSession(data);
        return data;
      } finally {
        this.loading = false;
      }
    },
    setSession(data) {
      this.user = data.user;
      this.sellerId = data.sellerId;
      this.customerId = data.customerId;
      this.accessToken = data.accessToken;
      this.initialized = true;
    },
    async refreshAccessToken() {
      const data = await authService.refresh();
      if (!data?.accessToken || !data.user) return null;
      this.setSession(data);
      return data.accessToken;
    },
    async restore() {
      if (this.initialized) return;
      try {
        const accessToken = await this.refreshAccessToken();
        if (!accessToken) this.clearSession();
      } catch {
        this.clearSession();
      } finally {
        this.initialized = true;
      }
    },
    async logout() {
      try {
        await authService.logout();
      } finally {
        this.clearSession();
      }
    },
    clearSession() {
      this.user = null;
      this.sellerId = null;
      this.customerId = null;
      this.accessToken = null;
      this.initialized = true;
    },
  },
});
