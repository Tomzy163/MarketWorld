import { defineStore } from 'pinia';
import { appConfig } from '../app/config.js';

export const useThemeStore = defineStore('theme', {
  state: () => ({ theme: appConfig.defaultTheme }),
  actions: {
    setTheme(value) {
      this.theme = value === 'light' ? 'light' : 'dark';
      if (typeof document !== 'undefined') document.documentElement.dataset.theme = this.theme;
    },
    toggle() {
      if (!appConfig.features.themeToggle) return;
      this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
    },
  },
});
