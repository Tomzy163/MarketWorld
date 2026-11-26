<template>
  <div class="public-shell">
    <a
      class="skip-link"
      href="#main-content"
    >Skip to main content</a>
    <AppHeader />
    <main
      id="main-content"
      class="public-main"
    >
      <slot />
    </main>
    <footer class="public-footer">
      © {{ year }} {{ config.name }}
    </footer>
    <ToastRegion />
  </div>
</template>
<script setup>
import { appConfig as config } from '../app/config.js';
import AppHeader from '../components/common/AppHeader.vue';
import ToastRegion from '../components/notifications/ToastRegion.vue';
const year = new Date().getFullYear();
</script>
