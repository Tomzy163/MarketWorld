<template>
  <RoleLayout>
    <section aria-labelledby="account-heading">
      <header class="page-heading">
        <div>
          <p class="eyebrow">
            Account
          </p>
          <h1 id="account-heading">
            My profile
          </h1>
          <p>Manage the personal details linked to your account.</p>
        </div>
      </header>
      <div
        v-if="loading"
        class="stack"
        aria-label="Loading profile"
      >
        <Skeleton /><Skeleton /><Skeleton />
      </div>
      <ErrorState
        v-else-if="loadError"
        title="Profile unavailable"
        :description="loadError"
      />
      <section
        v-else
        class="card"
        aria-labelledby="profile-details-title"
      >
        <div class="card-heading">
          <h2 id="profile-details-title">
            Personal details
          </h2>
          <Badge variant="success">
            {{ statusLabel }}
          </Badge>
        </div>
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
          @submit.prevent="save"
        >
          <TextField
            id="profile-first-name"
            v-model="form.firstName"
            name="firstName"
            label="First name"
            autocomplete="given-name"
            required
            maxlength="80"
          />
          <TextField
            id="profile-last-name"
            v-model="form.lastName"
            name="lastName"
            label="Last name"
            autocomplete="family-name"
            required
            maxlength="80"
          />
          <TextField
            id="profile-phone"
            v-model="form.phone"
            name="phone"
            label="Phone number"
            type="tel"
            autocomplete="tel"
            minlength="7"
            maxlength="32"
          />
          <div class="field">
            <span class="field-label">Email address</span>
            <p class="account-value">
              {{ auth.user?.email }}
            </p>
            <p class="field-help">
              To change your email address, contact support.
            </p>
          </div>
          <Button
            type="submit"
            :loading="saving"
          >
            {{ saving ? 'Saving…' : 'Save changes' }}
          </Button>
        </form>
      </section>
    </section>
  </RoleLayout>
</template>
<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useAuthStore } from '../../stores/auth.store.js';
import Badge from '../../components/common/Badge.vue';
import Button from '../../components/common/Button.vue';
import RoleLayout from '../../layouts/RoleLayout.vue';
import ErrorState from '../../components/common/ErrorState.vue';
import Skeleton from '../../components/common/Skeleton.vue';
import TextField from '../../components/forms/TextField.vue';
import { userService } from '../../services/user.service.js';
const auth = useAuthStore();
const loading = ref(true);
const saving = ref(false);
const loadError = ref('');
const error = ref('');
const message = ref('');
const form = reactive({ firstName: '', lastName: '', phone: '' });
const statusLabel = computed(() => (auth.user?.status === 'active' ? 'Active' : 'Pending'));
function fill(user = auth.user) {
  form.firstName = user?.firstName || '';
  form.lastName = user?.lastName || '';
  form.phone = user?.phone || '';
}
onMounted(async () => {
  try {
    const result = await userService.profile();
    auth.user = result.user;
    fill(result.user);
  } catch (requestError) {
    loadError.value = requestError.message;
  } finally {
    loading.value = false;
  }
});
async function save() {
  saving.value = true;
  error.value = '';
  message.value = '';
  try {
    const input = { firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    if (form.phone.trim()) input.phone = form.phone.trim();
    const result = await userService.updateProfile(input);
    auth.user = result.user;
    fill(result.user);
    message.value = 'Your profile was updated.';
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    saving.value = false;
  }
}
</script>
