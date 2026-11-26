import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';
import { appConfig } from '../app/config.js';

const allRoles = ['customer', 'seller', 'agent', 'admin', 'super_admin'];

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { title: 'A marketplace for independent sellers and customers', public: true },
    },
    { path: '/login', name: 'login', component: () => import('../views/auth/LoginView.vue'), meta: { guest: true, noindex: true, title: 'Sign in' } },
    { path: '/register', name: 'register', component: () => import('../views/auth/RegisterView.vue'), meta: { guest: true, registration: true, noindex: true, title: 'Create an account' } },
    { path: '/forgot-password', name: 'forgot-password', component: () => import('../views/auth/ForgotPasswordView.vue'), meta: { guest: true, noindex: true, title: 'Reset your password' } },
    { path: '/reset-password', name: 'reset-password', component: () => import('../views/auth/ResetPasswordView.vue'), meta: { noindex: true, title: 'Choose a new password' } },
    { path: '/verify-email', name: 'verify-email', component: () => import('../views/auth/VerifyEmailView.vue'), meta: { noindex: true, title: 'Verify your email' } },
    { path: '/oauth/callback', name: 'oauth-callback', component: () => import('../views/auth/OAuthCallbackView.vue'), meta: { noindex: true, title: 'Complete sign in' } },
    { path: '/dashboard', name: 'dashboard', component: () => import('../views/dashboard/DashboardView.vue'), meta: { requiresAuth: true, roles: allRoles, noindex: true, title: 'Workspace overview' } },
    { path: '/account', name: 'account', component: () => import('../views/dashboard/AccountView.vue'), meta: { requiresAuth: true, roles: allRoles, noindex: true, title: 'My profile' } },
    { path: '/account/security', name: 'account-security', component: () => import('../views/dashboard/SecurityView.vue'), meta: { requiresAuth: true, roles: allRoles, noindex: true, title: 'Security & sessions' } },
    { path: '/store/:slug', name: 'storefront', component: () => import('../views/storefront/StorefrontView.vue'), props: true, meta: { public: true, noindex: true, title: 'Storefront' } },
    { path: '/403', name: 'forbidden', component: () => import('../views/StatusView.vue'), props: { code: '403' }, meta: { title: 'Access denied', noindex: true } },
    { path: '/500', name: 'server-error', component: () => import('../views/StatusView.vue'), props: { code: '500' }, meta: { title: 'Request error', noindex: true } },
    { path: '/502', name: 'bad-gateway', component: () => import('../views/StatusView.vue'), props: { code: '502' }, meta: { title: 'Service unavailable', noindex: true } },
    { path: '/503', name: 'unavailable', component: () => import('../views/StatusView.vue'), props: { code: '503' }, meta: { title: 'Service unavailable', noindex: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue'), meta: { title: 'Page not found', noindex: true } },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.initialized) await auth.restore();
  if (to.meta.registration && !appConfig.features.registration) return { name: 'home' };
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.guest && auth.isAuthenticated) return { name: 'dashboard' };
  if (to.meta.roles && auth.isAuthenticated && !to.meta.roles.includes(auth.user?.role)) return { name: 'forbidden', replace: true };
  return true;
});

router.afterEach((to) => {
  const appName = appConfig.name;
  const pageTitle = to.name === 'storefront' && to.params.slug ? `${String(to.params.slug).replaceAll('-', ' ')} storefront` : to.meta.title || appName;
  document.title = `${pageTitle} · ${appName}`;
  const robots = document.querySelector('meta[name="robots"]');
  if (robots) robots.content = to.meta.noindex ? 'noindex,nofollow' : 'index,follow';
  const description = to.meta.description || (to.meta.noindex ? '' : 'A marketplace for independent sellers and their customers.');
  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[property="og:title"]', 'content', document.title);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[name="twitter:title"]', 'content', document.title);
  setMeta('meta[name="twitter:description"]', 'content', description);
  const canonical = to.meta.noindex ? '' : `${appConfig.frontendUrl || window.location.origin}${to.path}`;
  setLink('link[rel="canonical"]', 'href', canonical);
  setMeta('meta[property="og:url"]', 'content', canonical);
});

function setMeta(selector, attribute, value) {
  let element = document.querySelector(selector);
  if (!value) { element?.remove(); return; }
  if (!element) {
    element = document.createElement('meta');
    if (selector.includes('property=')) element.setAttribute('property', selector.match(/property="([^"]+)"/)?.[1] || '');
    else element.setAttribute('name', selector.match(/name="([^"]+)"/)?.[1] || '');
    document.head.append(element);
  }
  element.setAttribute(attribute, value);
}

function setLink(selector, attribute, value) {
  let element = document.querySelector(selector);
  if (!value) { element?.remove(); return; }
  if (!element) { element = document.createElement('link'); element.rel = 'canonical'; document.head.append(element); }
  element.setAttribute(attribute, value);
}

export default router;
