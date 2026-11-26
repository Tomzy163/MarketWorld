<template>
  <details class="dropdown">
    <summary :aria-label="label">
      <slot name="trigger" /><Icon name="chevron-down" />
    </summary>
    <div
      class="account-menu-panel"
      role="group"
      :aria-label="label"
    >
      <slot />
    </div>
  </details>
</template>
<script setup>
import Icon from './Icon.vue';
defineProps({ label: { type: String, required: true } });
</script>
