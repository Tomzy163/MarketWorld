<template>
  <header class="public-header">
    <RouterLink
      class="brand-lockup"
      to="/"
      :aria-label="`${config.name} home`"
    >
      <span
        class="brand-mark"
        aria-hidden="true"
      >M</span>
      <span><span class="brand-name">{{ config.name }}</span><span class="brand-subtitle">{{ config.subtitle }}</span></span>
    </RouterLink>
    <nav
      class="public-nav"
      aria-label="Account navigation"
    >
      <RouterLink
        v-if="auth.isAuthenticated"
        to="/dashboard"
      >
        Workspace
      </RouterLink>
      <RouterLink
        v-else
        to="/login"
      >
        Sign in
      </RouterLink>
      <CartSummary />
      <RouterLink
        v-if="!auth.isAuthenticated && config.features.registration"
        class="button"
        to="/register"
      >
        Create account
      </RouterLink>
      <button
        v-if="auth.isAuthenticated"
        class="button button-secondary"
        type="button"
        @click="signOut"
      >
        Sign out
      </button>
    </nav>
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { appConfig as config } from '../../app/config.js';
import { useAuthStore } from '../../stores/auth.store.js';
import CartSummary from './CartSummary.vue';

const router = useRouter();
const auth = useAuthStore();
async function signOut() {
  try {
    await auth.logout();
  } catch {
    /* The local session is cleared even when the service is unreachable. */
  }
  router.replace('/');
}
</script>
