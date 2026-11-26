<template>
  <aside
    class="toasts"
    aria-label="Notifications"
    aria-live="polite"
    aria-relevant="additions text"
  >
    <div
      v-for="item in notifications.items"
      :key="item.id"
      class="toast"
      :class="item.type"
      role="status"
    >
      <span>{{ item.message }}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        @click="notifications.dismiss(item.id)"
      >
        ×
      </button>
    </div>
  </aside>
</template>
<script setup>
import { useNotificationStore } from '../../stores/notification.store.js';
const notifications = useNotificationStore();
</script>
