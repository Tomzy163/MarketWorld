<template>
  <AuthLayout>
    <section
      class="form-card"
      aria-labelledby="login-title"
    >
      <p class="eyebrow">
        Welcome back
      </p>
      <h1 id="login-title">
        Sign in
      </h1>
      <p class="form-intro">
        Use the email address and password connected to your account.
      </p>
      <p
        v-if="notice"
        class="inline-message"
        role="status"
      >
        {{ notice }}
      </p>
      <form
        class="form-stack"
        @submit.prevent="submit"
      >
        <TextField
          id="login-email"
          v-model="email"
          name="email"
          label="Email address"
          type="email"
          autocomplete="email"
          required
          :error="emailError"
        />
        <TextField
          id="login-password"
          v-model="password"
          name="password"
          label="Password"
          type="password"
          autocomplete="current-password"
          required
          :error="passwordError"
        />
        <p
          v-if="error"
          class="inline-message error"
          role="alert"
        >
          {{ error }}
        </p>
        <div class="form-actions">
          <Button
            type="submit"
            :loading="auth.loading"
          >
            {{
              auth.loading ? 'Signing in…' : 'Sign in'
            }}
          </Button>
          <RouterLink
            class="text-link"
            to="/forgot-password"
          >
            Forgot password?
          </RouterLink>
        </div>
      </form>
      <p
        v-if="config.features.registration"
        class="form-note"
      >
        New to {{ config.name }}? <RouterLink to="/register">
          Create an account
        </RouterLink>.
      </p>
    </section>
  </AuthLayout>
</template>
<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { appConfig as config } from '../../app/config.js';
import AuthLayout from '../../layouts/AuthLayout.vue';
import Button from '../../components/common/Button.vue';
import TextField from '../../components/forms/TextField.vue';
import { useAuthStore } from '../../stores/auth.store.js';
const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const email = ref('');
const password = ref('');
const error = ref('');
const notice = computed(() => (typeof route.query.message === 'string' ? route.query.message : ''));
const emailError = computed(() =>
  email.value && !/^\S+@\S+\.\S+$/.test(email.value) ? 'Enter a valid email address.' : '',
);
const passwordError = computed(() =>
  password.value && password.value.length < 1 ? 'Enter your password.' : '',
);
async function submit() {
  error.value = '';
  if (emailError.value || passwordError.value || !email.value || !password.value) {
    error.value = 'Enter your email address and password to continue.';
    return;
  }
  try {
    await auth.login({ email: email.value, password: password.value });
    const redirect = route.query.redirect;
    const destination =
      typeof redirect === 'string' &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      !redirect.includes('\\')
        ? redirect
        : '/dashboard';
    await router.replace(destination);
  } catch (requestError) {
    error.value = requestError.message;
  }
}
</script>
