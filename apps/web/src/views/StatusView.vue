<template>
  <AppShell>
    <section
      class="status-page"
      aria-labelledby="status-title"
    >
      <span class="status-code">{{ code }}</span>
      <h1 id="status-title">
        {{ content.title }}
      </h1>
      <p>{{ content.description }}</p>
      <div class="status-actions">
        <RouterLink
          class="button"
          to="/"
        >
          Return home
        </RouterLink><RouterLink
          v-if="auth.isAuthenticated"
          class="button button-secondary"
          to="/dashboard"
        >
          Open workspace
        </RouterLink>
      </div>
    </section>
  </AppShell>
</template>
<script setup>
import { computed, watchEffect } from 'vue';
import { appConfig } from '../app/config.js';
import { useAuthStore } from '../stores/auth.store.js';
import AppShell from '../components/common/AppShell.vue';
const props = defineProps({ code: { type: String, default: '404' } });
const auth = useAuthStore();
const pages = {
  403: {
    title: 'You do not have access to this page',
    description: 'Sign in with an account that has access, or return to the home page.',
  },
  404: {
    title: 'Page not found',
    description: 'The page you requested could not be found. Check the address or return home.',
  },
  500: {
    title: 'We could not complete that request',
    description: 'Something went wrong on our side. Please try again in a moment.',
  },
  502: {
    title: 'We could not reach the service',
    description: 'A service is temporarily out of reach. Please try again shortly.',
  },
  503: {
    title: 'Service temporarily unavailable',
    description: 'We are having trouble reaching this service. Please try again shortly.',
  },
};
const content = computed(() => pages[props.code] || pages['404']);
watchEffect(() => {
  document.title = `${content.value.title} · ${appConfig.name}`;
});
</script>
