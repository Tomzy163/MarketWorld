<template>
  <span
    class="spinner"
    role="status"
    :aria-label="label"
  ><span class="visually-hidden">{{ label }}</span></span>
</template>
<script setup>
defineProps({ label: { type: String, default: 'Loading' } });
</script>
