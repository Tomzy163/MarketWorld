<template>
  <span
    class="avatar"
    :aria-label="name ? `Account for ${name}` : 'Account'"
    role="img"
  >{{
    initials
  }}</span>
</template>
<script setup>
import { computed } from 'vue';
const props = defineProps({ name: { type: String, default: '' } });
const initials = computed(
  () =>
    props.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'A',
);
</script>
