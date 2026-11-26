<template>
  <label
    class="global-search"
    :class="className"
  >
    <Icon name="search" />
    <span class="visually-hidden">{{ label }}</span>
    <input
      :value="modelValue"
      :placeholder="placeholder"
      type="search"
      @input="$emit('update:modelValue', $event.target.value)"
    >
  </label>
</template>
<script setup>
import Icon from './Icon.vue';
defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: 'Search' },
  placeholder: { type: String, default: 'Search' },
  className: { type: String, default: '' },
});
defineEmits(['update:modelValue']);
</script>
