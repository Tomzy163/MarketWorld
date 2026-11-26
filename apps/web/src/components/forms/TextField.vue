<template>
  <div class="field">
    <label :for="fieldId">{{ label }}</label>
    <input
      :id="fieldId"
      :value="modelValue"
      :type="type"
      :name="name"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :required="required"
      :minlength="minlength"
      :maxlength="maxlength"
      :disabled="disabled"
      :aria-describedby="describedBy"
      :aria-invalid="Boolean(error)"
      @input="$emit('update:modelValue', $event.target.value)"
    >
    <p
      v-if="help"
      :id="helpId"
      class="field-help"
    >
      {{ help }}
    </p>
    <p
      v-if="error"
      :id="errorId"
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
  name: { type: String, default: '' },
  label: { type: String, required: true },
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
  autocomplete: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  required: { type: Boolean, default: false },
  minlength: { type: [String, Number], default: undefined },
  maxlength: { type: [String, Number], default: undefined },
  disabled: { type: Boolean, default: false },
  help: { type: String, default: '' },
  error: { type: String, default: '' },
});
defineEmits(['update:modelValue']);
const fieldId = computed(
  () => props.id || props.name || `field-${Math.random().toString(36).slice(2)}`,
);
const helpId = computed(() => `${fieldId.value}-help`);
const errorId = computed(() => `${fieldId.value}-error`);
const describedBy = computed(
  () =>
    [props.help ? helpId.value : '', props.error ? errorId.value : ''].filter(Boolean).join(' ') ||
    undefined,
);
</script>
