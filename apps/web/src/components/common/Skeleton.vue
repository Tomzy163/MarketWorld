<template>
  <span
    class="skeleton"
    :class="shape"
    aria-hidden="true"
  />
</template>
<script setup>
defineProps({ shape: { type: String, default: '' } });
</script>
