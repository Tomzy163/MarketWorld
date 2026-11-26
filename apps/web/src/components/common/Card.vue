<template>
  <section
    class="card"
    :class="className"
  >
    <slot />
  </section>
</template>
<script setup>
defineProps({ className: { type: String, default: '' } });
</script>
