<template>
  <component
    :is="as"
    :class="['button', `button-${variant}`]"
    :type="as === 'button' ? type : undefined"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <span
      v-if="loading"
      class="button-spinner"
      aria-hidden="true"
    />
    <slot />
  </component>
</template>
<script setup>
defineProps({
  as: { type: String, default: 'button' },
  type: { type: String, default: 'button' },
  variant: { type: String, default: 'primary' },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
});
</script>
