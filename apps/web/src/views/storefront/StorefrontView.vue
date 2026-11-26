<template>
  <AppShell>
    <section aria-labelledby="store-heading">
      <p class="eyebrow">
        Storefront
      </p>
      <h1 id="store-heading">
        {{ title }}
      </h1>
      <p
        v-if="demoData"
        class="inline-message"
        role="status"
      >
        Showing sample products while this store’s catalog is unavailable.
      </p>
      <p
        v-if="error"
        class="inline-message error"
        role="alert"
      >
        {{ error }}
      </p>
      <div
        v-if="loading"
        class="empty-state"
        role="status"
      >
        Loading products…
      </div>
      <div
        v-else-if="products.length"
        class="product-grid"
      >
        <ProductCard
          v-for="product in products"
          :key="product.id"
          :product="product"
          @add="cart.add"
        />
      </div>
      <EmptyState
        v-else
        title="No products yet"
        description="This storefront has no published products to show."
      />
    </section>
  </AppShell>
</template>
<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { request } from '../../services/api.js';
import { useCartStore } from '../../stores/cart.store.js';
import EmptyState from '../../components/common/EmptyState.vue';
import ProductCard from '../../components/products/ProductCard.vue';
import AppShell from '../../components/common/AppShell.vue';
const route = useRoute();
const cart = useCartStore();
const slug = computed(() => {
  const value = route.params.slug;
  return (Array.isArray(value) ? value[0] : value || '').toString();
});
const title = computed(() => slug.value.replaceAll('-', ' '));
const products = ref([]);
const loading = ref(false);
const demoData = ref(false);
const error = ref('');

watch(slug, loadProducts, { immediate: true });

async function loadProducts() {
  if (!slug.value) return;
  loading.value = true;
  error.value = '';
  demoData.value = false;
  try {
    const data = await request(`/store/${encodeURIComponent(slug.value)}/products`, {
      skipAuthHeader: true,
      skipAuthRefresh: true,
    });
    products.value = Array.isArray(data?.products)
      ? data.products
      : Array.isArray(data)
        ? data
        : [];
  } catch {
    products.value = [
      {
        id: 'sample-1',
        name: 'Handmade Market Tote',
        category: 'Accessories',
        description: 'A sturdy everyday bag from the sample catalog.',
        price: 8500,
      },
      {
        id: 'sample-2',
        name: 'Ceramic Table Vase',
        category: 'Home',
        description: 'A simple accent piece from the sample catalog.',
        price: 12500,
      },
    ];
    demoData.value = true;
  } finally {
    loading.value = false;
  }
}
</script>
