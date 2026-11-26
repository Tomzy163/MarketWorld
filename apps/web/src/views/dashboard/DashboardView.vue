<template>
  <RoleLayout>
    <section aria-labelledby="workspace-heading">
      <header class="page-heading">
        <div>
          <p class="eyebrow">
            {{ roleLabel }} workspace
          </p>
          <h1 id="workspace-heading">
            Overview
          </h1>
          <p>Your account details and security settings are available here.</p>
        </div>
      </header>
      <div class="welcome-card">
        <div>
          <p class="eyebrow">
            Welcome
          </p>
          <h2>{{ greeting }}</h2>
          <p>
            Manage the details for your {{ roleLabel.toLowerCase() }} account and keep your sign-in
            sessions up to date.
          </p>
          <div class="hero-actions">
            <RouterLink
              class="button"
              to="/account"
            >
              Review profile
            </RouterLink><RouterLink
              class="button button-secondary"
              to="/account/security"
            >
              Security & sessions
            </RouterLink>
          </div>
        </div>
        <dl class="account-summary">
          <dt>Email</dt>
          <dd>{{ auth.user?.email || '—' }}</dd>
          <dt>Account type</dt>
          <dd>{{ roleLabel }}</dd>
          <dt>Account status</dt>
          <dd>
            <Badge :variant="auth.user?.status === 'active' ? 'success' : 'warning'">
              {{
                statusLabel
              }}
            </Badge>
          </dd>
        </dl>
      </div>
      <div class="content-grid section-spaced">
        <Card class-name="span-6">
          <div class="card-heading">
            <h2>My profile</h2>
          </div>
          <p>Keep your name and contact details current.</p>
          <RouterLink
            class="text-link"
            to="/account"
          >
            Manage profile
          </RouterLink>
        </Card>
        <Card class-name="span-6">
          <div class="card-heading">
            <h2>Security & sessions</h2>
          </div>
          <p>Change your password or review active sign-ins.</p>
          <RouterLink
            class="text-link"
            to="/account/security"
          >
            Review security
          </RouterLink>
        </Card>
      </div>
    </section>
  </RoleLayout>
</template>
<script setup>
import { computed } from 'vue';
import { useAuthStore } from '../../stores/auth.store.js';
import Badge from '../../components/common/Badge.vue';
import Card from '../../components/common/Card.vue';
import RoleLayout from '../../layouts/RoleLayout.vue';
const auth = useAuthStore();
const roleLabel = computed(
  () =>
    ({
      customer: 'Customer',
      seller: 'Seller',
      agent: 'Support agent',
      admin: 'Administrator',
      super_admin: 'Super administrator',
    })[auth.user?.role] || 'Account',
);
const greeting = computed(() =>
  auth.user?.firstName ? `Hello, ${auth.user.firstName}` : 'Your workspace is ready',
);
const statusLabel = computed(() => (auth.user?.status === 'active' ? 'Active' : 'Pending'));
</script>
