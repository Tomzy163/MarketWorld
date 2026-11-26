<template>
  <label class="checkbox-field"><input
    :checked="modelValue"
    type="checkbox"
    @change="$emit('update:modelValue', $event.target.checked)"
  ><span>{{ label }}</span></label>
</template>
<script setup>
defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, required: true },
});
defineEmits(['update:modelValue']);
</script>
