<template>
  <RoleLayout>
    <section aria-labelledby="security-heading">
      <header class="page-heading">
        <div>
          <p class="eyebrow">
            Account
          </p>
          <h1 id="security-heading">
            Security & sessions
          </h1>
          <p>Update your password and review the sessions connected to your account.</p>
        </div>
      </header>
      <div class="content-grid">
        <section
          class="card span-6"
          aria-labelledby="password-heading"
        >
          <div class="card-heading">
            <h2 id="password-heading">
              Change password
            </h2>
          </div>
          <p
            v-if="passwordMessage"
            class="inline-message success"
            role="status"
          >
            {{ passwordMessage }}
          </p>
          <p
            v-if="passwordError"
            class="inline-message error"
            role="alert"
          >
            {{ passwordError }}
          </p>
          <form
            class="form-stack"
            @submit.prevent="changePassword"
          >
            <TextField
              id="current-password"
              v-model="passwordForm.currentPassword"
              name="currentPassword"
              label="Current password"
              type="password"
              autocomplete="current-password"
              required
            />
            <TextField
              id="new-password"
              v-model="passwordForm.newPassword"
              name="newPassword"
              label="New password"
              type="password"
              autocomplete="new-password"
              minlength="12"
              required
              help="Use at least 12 characters, including a number and uppercase and lowercase letters."
              :error="newPasswordError"
            />
            <TextField
              id="confirm-new-password"
              v-model="passwordForm.confirmPassword"
              name="confirmPassword"
              label="Confirm new password"
              type="password"
              autocomplete="new-password"
              required
              :error="confirmPasswordError"
            />
            <Button
              type="submit"
              :loading="changingPassword"
            >
              {{
                changingPassword ? 'Updating…' : 'Update password'
              }}
            </Button>
          </form>
        </section>
        <section
          class="card span-6"
          aria-labelledby="sessions-heading"
        >
          <div class="card-heading">
            <div>
              <h2 id="sessions-heading">
                Signed-in sessions
              </h2>
              <p class="subtle">
                Review recent sign-ins and revoke sessions you no longer use.
              </p>
            </div>
            <IconButton
              label="Refresh sessions"
              :disabled="sessionsLoading"
              @click="loadSessions"
            >
              <Icon name="refresh" />
            </IconButton>
          </div>
          <p
            v-if="sessionsError"
            class="inline-message error"
            role="alert"
          >
            {{ sessionsError }}
          </p>
          <div
            v-if="sessionsLoading"
            class="stack"
            aria-label="Loading sessions"
          >
            <Skeleton /><Skeleton /><Skeleton />
          </div>
          <EmptyState
            v-else-if="!sessions.length"
            title="No sessions found"
            description="Your active sign-ins will appear here."
          />
          <ul
            v-else
            class="session-list"
          >
            <li
              v-for="session in sessions"
              :key="session.id"
              class="session-row"
            >
              <div>
                <strong>{{ sessionLabel(session) }}</strong>
                <p>
                  Started {{ formatDate(session.created_at)
                  }}<span v-if="session.last_used_at">
                    · Last active {{ formatDate(session.last_used_at) }}</span>
                </p>
                <Badge :variant="isActive(session) ? 'success' : ''">
                  {{
                    isActive(session) ? 'Active' : session.revoked_at ? 'Revoked' : 'Expired'
                  }}
                </Badge>
              </div>
              <Button
                v-if="isActive(session)"
                variant="quiet"
                @click="requestRevoke(session)"
              >
                Revoke
              </Button>
            </li>
          </ul>
        </section>
      </div>
    </section>
    <ConfirmDialog
      v-model="confirmOpen"
      title="Revoke this session?"
      description="This sign-in will no longer be able to refresh its session."
      confirm-label="Revoke session"
      danger
      @confirm="revokeSelected"
    />
  </RoleLayout>
</template>
<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth.store.js';
import Badge from '../../components/common/Badge.vue';
import Button from '../../components/common/Button.vue';
import ConfirmDialog from '../../components/common/ConfirmDialog.vue';
import RoleLayout from '../../layouts/RoleLayout.vue';
import EmptyState from '../../components/common/EmptyState.vue';
import Icon from '../../components/common/Icon.vue';
import IconButton from '../../components/common/IconButton.vue';
import Skeleton from '../../components/common/Skeleton.vue';
import TextField from '../../components/forms/TextField.vue';
import { userService } from '../../services/user.service.js';
const auth = useAuthStore();
const router = useRouter();
const sessions = ref([]);
const sessionsLoading = ref(true);
const sessionsError = ref('');
const changingPassword = ref(false);
const passwordError = ref('');
const passwordMessage = ref('');
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' });
const confirmOpen = ref(false);
const selectedSession = ref(null);
const newPasswordError = computed(() =>
  passwordForm.newPassword &&
  (passwordForm.newPassword.length < 12 ||
    !/[a-z]/.test(passwordForm.newPassword) ||
    !/[A-Z]/.test(passwordForm.newPassword) ||
    !/[0-9]/.test(passwordForm.newPassword))
    ? 'Use 12 or more characters with uppercase, lowercase, and a number.'
    : '',
);
const confirmPasswordError = computed(() =>
  passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword
    ? 'Passwords do not match.'
    : '',
);
onMounted(loadSessions);
async function loadSessions() {
  sessionsLoading.value = true;
  sessionsError.value = '';
  try {
    const result = await userService.sessions();
    sessions.value = result.sessions || [];
  } catch (requestError) {
    sessionsError.value = requestError.message;
  } finally {
    sessionsLoading.value = false;
  }
}
function isActive(session) {
  return !session.revoked_at && new Date(session.expires_at).getTime() > Date.now();
}
function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function sessionLabel(session) {
  return `Sign-in from ${formatDate(session.created_at)}`;
}
function requestRevoke(session) {
  selectedSession.value = session;
  confirmOpen.value = true;
}
async function revokeSelected() {
  if (!selectedSession.value) return;
  sessionsError.value = '';
  try {
    await userService.revokeSession(selectedSession.value.id);
    await loadSessions();
  } catch (requestError) {
    sessionsError.value = requestError.message;
  } finally {
    selectedSession.value = null;
  }
}
async function changePassword() {
  passwordError.value = '';
  passwordMessage.value = '';
  if (newPasswordError.value || confirmPasswordError.value) {
    passwordError.value = 'Check the highlighted fields and try again.';
    return;
  }
  changingPassword.value = true;
  try {
    await userService.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
    auth.clearSession();
    await router.replace({
      name: 'login',
      query: { message: 'Your password was updated. Sign in again with your new password.' },
    });
  } catch (requestError) {
    passwordError.value = requestError.message;
  } finally {
    changingPassword.value = false;
  }
}
</script>
