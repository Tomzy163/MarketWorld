<template>
  <AuthLayout>
    <section
      class="form-card"
      aria-labelledby="forgot-title"
    >
      <p class="eyebrow">
        Account recovery
      </p>
      <h1 id="forgot-title">
        Reset your password
      </h1>
      <p class="form-intro">
        Enter your account email and we’ll send a reset link if it matches an account.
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
        class="form-stack"
        @submit.prevent="submit"
      >
        <TextField
          id="forgot-email"
          v-model="email"
          name="email"
          label="Email address"
          type="email"
          autocomplete="email"
          required
        />
        <Button
          type="submit"
          :loading="loading"
        >
          {{
            loading ? 'Sending…' : 'Send reset link'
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
import { ref } from 'vue';
import AuthLayout from '../../layouts/AuthLayout.vue';
import Button from '../../components/common/Button.vue';
import TextField from '../../components/forms/TextField.vue';
import { authService } from '../../services/auth.service.js';
const email = ref('');
const loading = ref(false);
const error = ref('');
const message = ref('');
async function submit() {
  loading.value = true;
  error.value = '';
  message.value = '';
  try {
    await authService.forgotPassword(email.value.trim());
    message.value = 'If an account uses this email, a reset link will arrive shortly.';
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}
</script>
