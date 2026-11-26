<template>
  <AuthLayout>
    <section
      class="form-card status-page"
      aria-labelledby="oauth-title"
    >
      <span class="status-code">Account access</span>
      <h1 id="oauth-title">
        Sign-in could not be completed
      </h1>
      <p>This sign-in option is not available yet. Use your email and password to continue.</p>
      <div class="status-actions">
        <RouterLink
          class="button"
          to="/login"
        >
          Go to sign in
        </RouterLink>
      </div>
    </section>
  </AuthLayout>
</template>
<script setup>
import AuthLayout from '../../layouts/AuthLayout.vue';
</script>
