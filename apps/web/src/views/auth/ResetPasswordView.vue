<template>
  <AuthLayout>
    <section
      class="form-card"
      aria-labelledby="reset-title"
    >
      <p class="eyebrow">
        Account recovery
      </p>
      <h1 id="reset-title">
        Choose a new password
      </h1>
      <p
        v-if="!token"
        class="inline-message error"
        role="alert"
      >
        This reset link is missing or invalid. Request a new one to continue.
      </p>
      <p
        v-if="message"
        class="inline-message success"
        role="status"
      >
        {{ message }}
      </p>
      <p
        v-if="error"
        class="inline-message error"
        role="alert"
      >
        {{ error }}
      </p>
      <form
        v-if="token && !message"
        class="form-stack"
        @submit.prevent="submit"
      >
        <TextField
          id="reset-password"
          v-model="password"
          name="password"
          label="New password"
          type="password"
          autocomplete="new-password"
          minlength="12"
          required
          help="Use at least 12 characters, including a number and uppercase and lowercase letters."
          :error="passwordError"
        />
        <TextField
          id="reset-confirm-password"
          v-model="confirmPassword"
          name="confirmPassword"
          label="Confirm new password"
          type="password"
          autocomplete="new-password"
          required
          :error="confirmError"
        />
        <Button
          type="submit"
          :loading="loading"
        >
          {{
            loading ? 'Updating…' : 'Set new password'
          }}
        </Button>
      </form>
      <p class="form-note">
        <RouterLink to="/login">
          Return to sign in
        </RouterLink>
      </p>
    </section>
  </AuthLayout>
</template>
<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import AuthLayout from '../../layouts/AuthLayout.vue';
import Button from '../../components/common/Button.vue';
import TextField from '../../components/forms/TextField.vue';
import { authService } from '../../services/auth.service.js';
const route = useRoute();
const token = typeof route.query.token === 'string' ? route.query.token : '';
const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const error = ref('');
const message = ref('');
const passwordError = computed(() =>
  password.value &&
  (password.value.length < 12 ||
    !/[a-z]/.test(password.value) ||
    !/[A-Z]/.test(password.value) ||
    !/[0-9]/.test(password.value))
    ? 'Use 12 or more characters with uppercase, lowercase, and a number.'
    : '',
);
const confirmError = computed(() =>
  confirmPassword.value && confirmPassword.value !== password.value
    ? 'Passwords do not match.'
    : '',
);
async function submit() {
  loading.value = true;
  error.value = '';
  if (passwordError.value || confirmError.value) {
    error.value = 'Check the highlighted fields and try again.';
    loading.value = false;
    return;
  }
  try {
    await authService.resetPassword({ token, password: password.value });
    message.value = 'Your password has been updated. Sign in with your new password.';
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}
</script>
