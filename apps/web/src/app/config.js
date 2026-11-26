const env = import.meta.env;

function readString(value, fallback = '') {
  const normalized = value?.trim();
  return normalized || fallback;
}

function readBoolean(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes'].includes(value.toLowerCase());
}

function readNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const apiOrigin = readString(env.VITE_API_BASE_URL).replace(/\/$/, '');
const apiVersion = readString(env.VITE_API_VERSION, 'v1').replace(/^\/+|\/+$/g, '');
const apiPath = `/api/${apiVersion}`;
const apiBaseUrl = apiOrigin
  ? apiOrigin.endsWith(apiPath)
    ? apiOrigin
    : `${apiOrigin}${apiPath}`
  : apiPath;

export const appConfig = Object.freeze({
  name: readString(env.VITE_APP_NAME, 'MarketWorld'),
  subtitle: readString(env.VITE_APP_SUBTITLE, 'Marketplace'),
  tagline: readString(env.VITE_APP_TAGLINE, 'A simpler way to run your marketplace business.'),
  apiBaseUrl,
  frontendUrl: readString(env.VITE_FRONTEND_URL),
  socketUrl: readString(env.VITE_SOCKET_URL),
  platformDomain: readString(env.VITE_PLATFORM_DOMAIN),
  supportEmail: readString(env.VITE_SUPPORT_EMAIL),
  currency: readString(env.VITE_DEFAULT_CURRENCY, 'NGN'),
  defaultTheme: readString(env.VITE_DEFAULT_THEME, 'dark') === 'light' ? 'light' : 'dark',
  pageSize: readNumber(env.VITE_PAGE_SIZE_DEFAULT, 20),
  maxUploadMb: readNumber(env.VITE_MAX_UPLOAD_MB, 10),
  trialDaysDisplay: readNumber(env.VITE_TRIAL_DAYS_DISPLAY, 30),
  googleOAuthEnabled: readBoolean(env.VITE_GOOGLE_OAUTH_ENABLED),
  features: Object.freeze({
    registration: readBoolean(env.VITE_FEATURE_REGISTRATION, true),
    liveChat: readBoolean(env.VITE_FEATURE_LIVE_CHAT),
    reviews: readBoolean(env.VITE_FEATURE_REVIEWS),
    pwa: readBoolean(env.VITE_FEATURE_PWA),
    ai: readBoolean(env.VITE_FEATURE_AI),
    themeToggle: readBoolean(env.VITE_FEATURE_THEME_TOGGLE),
  }),
});
