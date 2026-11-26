<template>
  <div
    class="error-state"
    role="alert"
  >
    <h2>{{ title }}</h2>
    <p>{{ description }}</p>
    <Button
      v-if="retry"
      variant="secondary"
      @click="$emit('retry')"
    >
      Try again
    </Button>
  </div>
</template>
<script setup>
import Button from './Button.vue';
defineProps({
  title: { type: String, default: 'Something went wrong' },
  description: { type: String, default: 'Please try again in a moment.' },
  retry: { type: Boolean, default: false },
});
defineEmits(['retry']);
</script>
