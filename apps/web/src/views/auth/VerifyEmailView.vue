<template>
  <AuthLayout>
    <section
      class="form-card"
      aria-labelledby="verify-title"
    >
      <p class="eyebrow">
        Email verification
      </p>
      <h1 id="verify-title">
        {{ title }}
      </h1>
      <div
        v-if="loading"
        class="row"
        role="status"
      >
        <Spinner label="Verifying email" />
        <p>Checking your verification link…</p>
      </div>
      <p
        v-else
        :class="['inline-message', success ? 'success' : 'error']"
        role="status"
      >
        {{ message }}
      </p>
      <RouterLink
        v-if="!loading && success"
        class="button"
        to="/login"
      >
        Continue to sign in
      </RouterLink>
      <RouterLink
        v-else-if="!loading"
        class="text-link"
        to="/register"
      >
        Create another account
      </RouterLink>
    </section>
  </AuthLayout>
</template>
<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import AuthLayout from '../../layouts/AuthLayout.vue';
import Spinner from '../../components/common/Spinner.vue';
import { authService } from '../../services/auth.service.js';
const route = useRoute();
const loading = ref(true);
const success = ref(false);
const message = ref('');
const title = computed(() =>
  loading.value
    ? 'Verifying your email'
    : success.value
      ? 'Email verified'
      : 'Link could not be verified',
);
onMounted(async () => {
  const token = typeof route.query.token === 'string' ? route.query.token : '';
  if (!token) {
    message.value = 'This verification link is missing or invalid.';
    loading.value = false;
    return;
  }
  try {
    await authService.verifyEmail(token);
    success.value = true;
    message.value = 'Your account is ready. You can now sign in.';
  } catch (requestError) {
    message.value = requestError.message;
  } finally {
    loading.value = false;
  }
});
</script>
