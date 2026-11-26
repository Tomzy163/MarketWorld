<template>
  <AuthLayout>
    <section
      class="form-card"
      aria-labelledby="register-title"
    >
      <p class="eyebrow">
        Get started
      </p>
      <h1 id="register-title">
        Create an account
      </h1>
      <p class="form-intro">
        Choose a customer account or set up your seller profile.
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
          id="register-first-name"
          v-model="form.firstName"
          name="firstName"
          label="First name"
          autocomplete="given-name"
          required
        />
        <TextField
          id="register-last-name"
          v-model="form.lastName"
          name="lastName"
          label="Last name"
          autocomplete="family-name"
          required
        />
        <TextField
          id="register-email"
          v-model="form.email"
          name="email"
          label="Email address"
          type="email"
          autocomplete="email"
          required
        />
        <TextField
          id="register-phone"
          v-model="form.phone"
          name="phone"
          label="Phone number"
          type="tel"
          autocomplete="tel"
        />
        <TextField
          id="register-password"
          v-model="form.password"
          name="password"
          label="Password"
          type="password"
          autocomplete="new-password"
          minlength="12"
          required
          help="Use at least 12 characters, including a number and uppercase and lowercase letters."
          :error="passwordError"
        />
        <TextField
          id="register-confirm-password"
          v-model="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autocomplete="new-password"
          required
          :error="confirmError"
        />
        <SelectField
          id="register-role"
          v-model="form.role"
          label="Account type"
          required
        >
          <option value="customer">
            Customer
          </option>
          <option value="seller">
            Seller
          </option>
        </SelectField>
        <template v-if="form.role === 'seller'">
          <TextField
            id="register-business"
            v-model="form.businessName"
            name="businessName"
            label="Business name"
            autocomplete="organization"
            required
          />
          <TextField
            id="register-legal-name"
            v-model="form.legalName"
            name="legalName"
            label="Legal business name"
            autocomplete="organization"
            required
          />
          <TextField
            id="register-store"
            v-model="form.storeName"
            name="storeName"
            label="Store name"
            required
          />
          <TextField
            id="register-store-slug"
            v-model="form.storeSlug"
            name="storeSlug"
            label="Store URL slug"
            autocomplete="off"
            required
          />
        </template>
        <Button
          type="submit"
          :loading="loading"
        >
          {{
            loading ? 'Creating account…' : 'Create account'
          }}
        </Button>
      </form>
      <p class="form-note">
        Already have an account? <RouterLink to="/login">
          Sign in
        </RouterLink>.
      </p>
    </section>
  </AuthLayout>
</template>
<script setup>
import { computed, reactive, ref } from 'vue';
import { appConfig } from '../../app/config.js';
import AuthLayout from '../../layouts/AuthLayout.vue';
import Button from '../../components/common/Button.vue';
import SelectField from '../../components/forms/SelectField.vue';
import TextField from '../../components/forms/TextField.vue';
import { authService } from '../../services/auth.service.js';
const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  role: 'customer',
  businessName: '',
  legalName: '',
  storeName: '',
  storeSlug: '',
});
const confirmPassword = ref('');
const loading = ref(false);
const message = ref('');
const error = ref('');
const passwordError = computed(() => {
  const value = form.password;
  if (!value) return '';
  if (value.length < 12 || !/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value))
    return 'Use 12 or more characters with uppercase, lowercase, and a number.';
  return '';
});
const confirmError = computed(() =>
  confirmPassword.value && confirmPassword.value !== form.password ? 'Passwords do not match.' : '',
);
async function submit() {
  loading.value = true;
  error.value = '';
  message.value = '';
  if (!appConfig.features.registration) {
    error.value = 'Account creation is currently unavailable.';
    loading.value = false;
    return;
  }
  if (passwordError.value || confirmError.value) {
    error.value = 'Check the highlighted fields and try again.';
    loading.value = false;
    return;
  }
  try {
    const input = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      password: form.password,
      role: form.role,
    };
    if (form.role === 'seller')
      Object.assign(input, {
        businessName: form.businessName.trim(),
        legalName: form.legalName.trim(),
        storeName: form.storeName.trim(),
        storeSlug: form.storeSlug.trim().toLowerCase(),
      });
    await authService.register(input);
    message.value =
      'Your account was created. Check your email for a verification link before signing in.';
  } catch (requestError) {
    error.value =
      requestError.code === 'EMAIL_ALREADY_REGISTERED' && requestError.status === 409
        ? 'An account already exists for this email address. Sign in or use a different email.'
        : requestError.message;
  } finally {
    loading.value = false;
  }
}
</script>
