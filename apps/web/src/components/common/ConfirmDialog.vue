<template>
  <dialog
    ref="dialog"
    class="dialog-card"
    :aria-labelledby="titleId"
    @close="onNativeClose"
  >
    <h2 :id="titleId">
      {{ title }}
    </h2>
    <p>{{ description }}</p>
    <div class="form-actions">
      <Button
        variant="secondary"
        @click="close(false)"
      >
        Cancel
      </Button><Button
        :variant="danger ? 'danger' : 'primary'"
        @click="close(true)"
      >
        {{
          confirmLabel
        }}
      </Button>
    </div>
  </dialog>
</template>
<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import Button from './Button.vue';
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, required: true },
  description: { type: String, required: true },
  confirmLabel: { type: String, default: 'Confirm' },
  danger: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue', 'confirm', 'cancel']);
const dialog = ref(null);
const titleId = `dialog-title-${Math.random().toString(36).slice(2)}`;
let actionClose = false;
watch(
  () => props.modelValue,
  async (open) => {
    await nextTick();
    if (!dialog.value) return;
    if (open && !dialog.value.open) dialog.value.showModal();
    if (!open && dialog.value.open) dialog.value.close();
  },
);
function close(confirmed) {
  actionClose = true;
  emit('update:modelValue', false);
  dialog.value?.close();
  actionClose = false;
  emit(confirmed ? 'confirm' : 'cancel');
}
function onNativeClose() {
  if (!actionClose && props.modelValue) {
    emit('update:modelValue', false);
    emit('cancel');
  }
}
onBeforeUnmount(() => {
  if (dialog.value?.open) dialog.value.close();
});
</script>
