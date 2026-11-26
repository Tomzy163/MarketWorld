<template>
  <details
    v-if="cart.items.length"
    class="cart-summary"
  >
    <summary>Cart · {{ cart.count }}</summary>
    <div class="cart-summary-panel">
      <ul>
        <li
          v-for="item in cart.items"
          :key="item.productId"
        >
          <span>{{ item.productId }} × {{ item.quantity }}</span>
          <button
            class="text-button"
            type="button"
            @click="cart.remove(item.productId)"
          >
            Remove
          </button>
        </li>
      </ul>
      <button
        class="button button-secondary"
        type="button"
        @click="cart.clear()"
      >
        Clear cart
      </button>
      <p class="subtle">
        The server recalculates prices and totals at checkout.
      </p>
    </div>
  </details>
</template>

<script setup>
import { useCartStore } from '../../stores/cart.store.js';

const cart = useCartStore();
</script>
