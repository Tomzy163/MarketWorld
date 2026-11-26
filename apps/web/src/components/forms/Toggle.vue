<template>
  <label class="toggle-field"><span>{{ label }}</span><input
    :checked="modelValue"
    type="checkbox"
    role="switch"
    @change="$emit('update:modelValue', $event.target.checked)"
  ></label>
</template>
<script setup>
defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, required: true },
});
defineEmits(['update:modelValue']);
</script>
