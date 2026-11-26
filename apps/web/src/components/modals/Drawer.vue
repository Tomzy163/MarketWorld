<template>
  <dialog
    ref="dialog"
    class="drawer-dialog"
    :aria-labelledby="titleId"
    @close="onClose"
  >
    <header class="card-heading">
      <h2 :id="titleId">
        {{ title }}
      </h2>
      <button
        class="icon-button"
        type="button"
        aria-label="Close panel"
        @click="dialog?.close()"
      >
        <Icon name="close" />
      </button>
    </header>
    <slot />
  </dialog>
</template>
<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import Icon from '../common/Icon.vue';
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, required: true },
});
const emit = defineEmits(['update:modelValue']);
const dialog = ref(null);
const titleId = `drawer-title-${Math.random().toString(36).slice(2)}`;
watch(
  () => props.modelValue,
  async (open) => {
    await nextTick();
    if (!dialog.value) return;
    if (open && !dialog.value.open) dialog.value.showModal();
    if (!open && dialog.value.open) dialog.value.close();
  },
);
function onClose() {
  emit('update:modelValue', false);
}
onBeforeUnmount(() => {
  if (dialog.value?.open) dialog.value.close();
});
</script>
