<template>
  <AppShell>
    <section
      class="hero"
      aria-labelledby="home-heading"
    >
      <div class="hero-inner">
        <p class="eyebrow">
          {{ config.name }}
        </p>
        <h1 id="home-heading">
          {{ config.tagline }}
        </h1>
        <p class="hero-copy">
          A shared marketplace for independent sellers and the people who shop with them.
        </p>
        <div class="hero-actions">
          <RouterLink
            v-if="config.features.registration"
            class="button"
            to="/register"
          >
            Create an account
          </RouterLink>
          <RouterLink
            class="button button-secondary"
            to="/login"
          >
            Sign in
          </RouterLink>
        </div>
      </div>
    </section>
  </AppShell>
</template>

<script setup>
import AppShell from '../components/common/AppShell.vue';
import { appConfig } from '../app/config.js';
const config = appConfig;
</script>
