<template>
  <div
    class="dashboard-shell"
    :class="{ 'sidebar-open': menuOpen }"
  >
    <a
      class="skip-link"
      href="#workspace-content"
    >Skip to workspace content</a>
    <aside
      id="workspace-sidebar"
      ref="sidebar"
      class="sidebar"
      aria-label="Workspace navigation"
      :aria-hidden="mobileViewport && !menuOpen ? 'true' : undefined"
      :inert="mobileViewport && !menuOpen"
    >
      <div class="sidebar-brand">
        <RouterLink
          class="brand-lockup"
          to="/dashboard"
        >
          <span
            class="brand-mark"
            aria-hidden="true"
          >M</span>
          <span><span class="brand-name">{{ config.name }}</span><span class="brand-subtitle">{{ config.subtitle }}</span></span>
        </RouterLink>
        <p class="sidebar-label">
          {{ roleLabel }} workspace
        </p>
      </div>
      <nav
        class="sidebar-menu"
        aria-label="Main navigation"
      >
        <RouterLink
          v-for="item in visibleNavigation"
          :key="item.path"
          :to="item.path"
          @click="closeMenu"
        >
          <Icon :name="item.icon" /><span>{{ item.label }}</span>
        </RouterLink>
      </nav>
      <div class="sidebar-bottom">
        Signed in as {{ roleLabel }}
      </div>
    </aside>
    <button
      v-if="menuOpen"
      class="sidebar-overlay"
      type="button"
      aria-label="Close navigation menu"
      @click="closeMenu"
    />
    <div class="workspace">
      <header class="topbar">
        <button
          ref="menuButton"
          class="icon-button mobile-menu-button"
          type="button"
          :aria-label="menuOpen ? 'Close navigation menu' : 'Open navigation menu'"
          aria-controls="workspace-sidebar"
          :aria-expanded="menuOpen"
          @click="toggleMenu"
        >
          <Icon :name="menuOpen ? 'close' : 'menu'" />
        </button>
        <SearchInput
          v-model="search"
          label="Search workspace navigation"
          placeholder="Search this workspace"
        />
        <div class="topbar-actions">
          <NotificationBell />
          <span
            class="topbar-divider"
            aria-hidden="true"
          />
          <details class="account-menu">
            <summary
              class="account-trigger"
              aria-label="Open account menu"
            >
              <Avatar :name="displayName" />
              <span class="account-copy"><strong>{{ displayName }}</strong><span>{{ roleLabel }}</span></span>
              <Icon name="chevron-down" />
            </summary>
            <div
              class="account-menu-panel"
              aria-label="Account menu"
            >
              <RouterLink to="/account">
                My profile
              </RouterLink>
              <RouterLink to="/account/security">
                Security & sessions
              </RouterLink>
              <button
                v-if="config.features.themeToggle"
                type="button"
                @click="theme.toggle()"
              >
                Switch to {{ theme.theme === 'dark' ? 'light' : 'dark' }} theme
              </button>
              <button
                type="button"
                @click="signOut"
              >
                <Icon name="logout" /> Sign out
              </button>
            </div>
          </details>
        </div>
      </header>
      <main
        id="workspace-content"
        class="content-wrap"
        tabindex="-1"
      >
        <p
          v-if="search && !visibleNavigation.length"
          class="visually-hidden"
          role="status"
        >
          No matching navigation items.
        </p>
        <slot />
      </main>
    </div>
    <ToastRegion />
  </div>
</template>
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { appConfig as config } from '../app/config.js';
import { useAuthStore } from '../stores/auth.store.js';
import { useThemeStore } from '../stores/theme.store.js';
import Avatar from '../components/common/Avatar.vue';
import Icon from '../components/common/Icon.vue';
import SearchInput from '../components/common/SearchInput.vue';
import NotificationBell from '../components/notifications/NotificationBell.vue';
import ToastRegion from '../components/notifications/ToastRegion.vue';

const auth = useAuthStore();
const theme = useThemeStore();
const router = useRouter();
const route = useRoute();
const menuOpen = ref(false);
const mobileViewport = ref(false);
const menuButton = ref(null);
const sidebar = ref(null);
const search = ref('');
const navigation = [
  { label: 'Overview', path: '/dashboard', icon: 'home' },
  { label: 'My profile', path: '/account', icon: 'user' },
  { label: 'Security & sessions', path: '/account/security', icon: 'shield' },
];
const visibleNavigation = computed(() =>
  navigation.filter(
    (item) => !search.value || item.label.toLowerCase().includes(search.value.toLowerCase()),
  ),
);
const displayName = computed(
  () =>
    [auth.user?.firstName, auth.user?.lastName].filter(Boolean).join(' ') ||
    auth.user?.email ||
    'Account',
);
const roleLabel = computed(
  () =>
    ({
      customer: 'Customer',
      seller: 'Seller',
      agent: 'Support agent',
      admin: 'Administrator',
      super_admin: 'Super administrator',
    })[auth.user?.role] || 'Account',
);

function toggleMenu() {
  menuOpen.value = !menuOpen.value;
}
function closeMenu() {
  if (!menuOpen.value) return;
  menuOpen.value = false;
  nextTick(() => menuButton.value?.focus());
}
function updateViewport() {
  mobileViewport.value = window.innerWidth <= 900;
  if (!mobileViewport.value) menuOpen.value = false;
}
function handleKeys(event) {
  if (!menuOpen.value) return;
  if (event.key === 'Escape') {
    closeMenu();
    return;
  }
  if (event.key !== 'Tab' || !sidebar.value) return;
  const focusable = [...sidebar.value.querySelectorAll('a[href], button:not(:disabled)')];
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
async function signOut() {
  try {
    await auth.logout();
  } catch {
    /* The local session is cleared even when the service is unreachable. */
  }
  router.replace({ name: 'home' });
}
watch(
  () => route.fullPath,
  () => {
    if (menuOpen.value) menuOpen.value = false;
  },
);
watch(menuOpen, async (open) => {
  if (open) {
    await nextTick();
    sidebar.value?.querySelector('a[href]')?.focus();
  }
});
onMounted(() => {
  updateViewport();
  window.addEventListener('resize', updateViewport);
  document.addEventListener('keydown', handleKeys);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewport);
  document.removeEventListener('keydown', handleKeys);
});
</script>
