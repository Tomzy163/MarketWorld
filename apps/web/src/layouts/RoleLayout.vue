<template>
  <component :is="activeLayout">
    <slot />
  </component>
</template>
<script setup>
import { computed } from 'vue';
import { useAuthStore } from '../stores/auth.store.js';
import CustomerLayout from './CustomerLayout.vue';
import SellerLayout from './SellerLayout.vue';
import AgentLayout from './AgentLayout.vue';
import AdminLayout from './AdminLayout.vue';
import SuperAdminLayout from './SuperAdminLayout.vue';
const auth = useAuthStore();
const layouts = {
  customer: CustomerLayout,
  seller: SellerLayout,
  agent: AgentLayout,
  admin: AdminLayout,
  super_admin: SuperAdminLayout,
};
const activeLayout = computed(() => layouts[auth.user?.role] || CustomerLayout);
</script>
