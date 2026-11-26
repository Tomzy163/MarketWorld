import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from '../router/index.js';
import { appConfig } from './config.js';
import { configureApiSession } from '../services/api.js';
import { useAuthStore } from '../stores/auth.store.js';
import { useThemeStore } from '../stores/theme.store.js';
import '../style.css';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
const auth = useAuthStore(pinia);
configureApiSession({
  getAccessToken: () => auth.accessToken,
  refreshAccessToken: () => auth.refreshAccessToken(),
  onAuthFailure: () => auth.logout(),
});

async function bootstrap() {
  await auth.restore();
  app.use(router);
  await router.isReady();
  useThemeStore(pinia).setTheme(appConfig.defaultTheme);
  document.title = appConfig.name;
  app.mount('#app');
  document.getElementById('app')?.removeAttribute(['data', 'v', 'app'].join('-'));
}

void bootstrap();
