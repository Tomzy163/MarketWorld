import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinia, setActivePinia } from 'pinia';
import { useCartStore } from '../src/stores/cart.store.js';

test('cart persists quantities and supports removal and clearing', () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  setActivePinia(createPinia());

  const cart = useCartStore();
  cart.add({ id: 'product-1', price: 100 });
  cart.add({ id: 'product-1', price: 999 });
  assert.equal(cart.count, 2);
  assert.deepEqual(JSON.parse(data.get('marketworld-cart')), [{ productId: 'product-1', quantity: 2 }]);

  cart.remove('product-1');
  assert.equal(cart.count, 0);
  cart.add({ id: 'product-2' });
  cart.clear();
  assert.deepEqual(JSON.parse(data.get('marketworld-cart')), []);
});
