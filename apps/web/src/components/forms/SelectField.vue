<template>
  <div class="field">
    <label :for="fieldId">{{ label }}</label><select
      :id="fieldId"
      :value="modelValue"
      :required="required"
      :aria-invalid="Boolean(error)"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <slot />
    </select>
    <p
      v-if="error"
      class="field-error"
    >
      {{ error }}
    </p>
  </div>
</template>
<script setup>
import { computed } from 'vue';
const props = defineProps({
  id: { type: String, default: '' },
  label: { type: String, required: true },
  modelValue: { type: String, default: '' },
  required: { type: Boolean, default: false },
  error: { type: String, default: '' },
});
defineEmits(['update:modelValue']);
const fieldId = computed(() => props.id || `select-${Math.random().toString(36).slice(2)}`);
</script>
