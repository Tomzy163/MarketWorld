<template>
  <section
    class="table-card"
    :aria-label="label"
  >
    <header class="table-toolbar">
      <SearchInput
        v-model="query"
        :label="`Search ${label}`"
        :placeholder="`Search ${label.toLowerCase()}…`"
      />
      <slot name="actions" />
    </header>
    <div
      class="table-scroll"
      tabindex="0"
      :aria-label="`${label} table. Scroll horizontally to view all columns.`"
    >
      <table>
        <caption class="visually-hidden">
          {{
            label
          }}
        </caption>
        <thead>
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
            >
              <button
                v-if="column.sortable !== false"
                class="table-sort"
                type="button"
                :aria-label="`Sort by ${column.label}`"
                @click="sort(column.key)"
              >
                {{ column.label
                }}<span
                  v-if="sortBy === column.key"
                  aria-hidden="true"
                >{{
                  sortDirection === 'asc' ? ' ↑' : ' ↓'
                }}</span>
              </button>
              <span v-else>{{ column.label }}</span>
            </th>
            <th
              v-if="$slots.rowActions"
              scope="col"
            >
              <span class="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody v-if="loading">
          <tr
            v-for="index in pageSize"
            :key="`skeleton-${index}`"
          >
            <td
              v-for="column in columns"
              :key="column.key"
            >
              <Skeleton />
            </td>
            <td v-if="$slots.rowActions">
              <Skeleton />
            </td>
          </tr>
        </tbody>
        <tbody v-else-if="visibleRows.length">
          <tr
            v-for="row in visibleRows"
            :key="row[rowKey]"
          >
            <td
              v-for="column in columns"
              :key="column.key"
            >
              {{ value(row, column.key) }}
            </td>
            <td v-if="$slots.rowActions">
              <slot
                name="rowActions"
                :row="row"
              />
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td :colspan="columns.length + ($slots.rowActions ? 1 : 0)">
              <EmptyState
                :title="emptyTitle"
                :description="emptyDescription"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <footer
      class="table-pagination"
      aria-label="Table pagination"
    >
      <span>{{ startItem }}–{{ endItem }} of {{ filteredRows.length }}</span>
      <div class="row">
        <button
          class="button button-secondary"
          type="button"
          :disabled="page <= 1"
          @click="page -= 1"
        >
          Previous
        </button><button
          class="button button-secondary"
          type="button"
          :disabled="page >= pageCount"
          @click="page += 1"
        >
          Next
        </button>
      </div>
    </footer>
  </section>
</template>
<script setup>
import { computed, ref, watch } from 'vue';
import { appConfig } from '../../app/config.js';
import EmptyState from '../common/EmptyState.vue';
import SearchInput from '../common/SearchInput.vue';
import Skeleton from '../common/Skeleton.vue';
const props = defineProps({
  label: { type: String, default: 'Records' },
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  rowKey: { type: String, default: 'id' },
  pageSize: { type: Number, default: appConfig.pageSize },
  emptyTitle: { type: String, default: 'Nothing here yet' },
  emptyDescription: { type: String, default: 'Records will appear here when they are available.' },
});
const query = ref('');
const page = ref(1);
const sortBy = ref('');
const sortDirection = ref('asc');
const debouncedQuery = ref('');
let searchTimer;
watch(query, (value) => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    debouncedQuery.value = value.trim().toLowerCase();
    page.value = 1;
  }, 250);
});
const filteredRows = computed(() => {
  let rows = props.rows.filter(
    (row) =>
      !debouncedQuery.value ||
      props.columns.some((column) =>
        String(value(row, column.key) ?? '')
          .toLowerCase()
          .includes(debouncedQuery.value),
      ),
  );
  if (sortBy.value)
    rows = [...rows].sort(
      (a, b) =>
        String(value(a, sortBy.value) ?? '').localeCompare(
          String(value(b, sortBy.value) ?? ''),
          undefined,
          { numeric: true },
        ) * (sortDirection.value === 'asc' ? 1 : -1),
    );
  return rows;
});
const pageCount = computed(() =>
  Math.max(1, Math.ceil(filteredRows.value.length / props.pageSize)),
);
const visibleRows = computed(() =>
  filteredRows.value.slice((page.value - 1) * props.pageSize, page.value * props.pageSize),
);
const startItem = computed(() =>
  filteredRows.value.length ? (page.value - 1) * props.pageSize + 1 : 0,
);
const endItem = computed(() => Math.min(page.value * props.pageSize, filteredRows.value.length));
function value(row, path) {
  return path.split('.').reduce((current, key) => current?.[key], row);
}
function sort(key) {
  if (sortBy.value === key) sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
  else {
    sortBy.value = key;
    sortDirection.value = 'asc';
  }
}
watch(pageCount, (count) => {
  if (page.value > count) page.value = count;
});
</script>
