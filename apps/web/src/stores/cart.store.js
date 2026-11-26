import { defineStore } from 'pinia';

export const useCartStore = defineStore('cart', {
  state: () => ({ items: loadItems() }),
  getters: {
    count: (state) => state.items.reduce((total, item) => total + item.quantity, 0),
  },
  actions: {
    add(product) {
      const existing = this.items.find((item) => item.productId === product.id);
      if (existing) existing.quantity += 1;
      else this.items.push({ productId: product.id, quantity: 1 });
      persistItems(this.items);
    },
    remove(productId) {
      this.items = this.items.filter((item) => item.productId !== productId);
      persistItems(this.items);
    },
    clear() {
      this.items = [];
      persistItems(this.items);
    },
    persist() {
      persistItems(this.items);
    },
  },
});

function loadItems() {
  try {
    const value = JSON.parse(globalThis.localStorage?.getItem('marketworld-cart') || '[]');
    return Array.isArray(value) ? value.filter((item) => item && typeof item.productId === 'string' && Number.isInteger(item.quantity) && item.quantity > 0) : [];
  } catch {
    return [];
  }
}

function persistItems(items) {
  try {
    globalThis.localStorage?.setItem('marketworld-cart', JSON.stringify(items));
  } catch {
    // Cart persistence is optional when storage is unavailable.
  }
}
