<script setup lang="ts">
defineProps<{
  currentPage: number;
  lastPage: number;
  total: number;
}>();

const emit = defineEmits<{
  (e: 'page', page: number): void;
}>();
</script>

<template>
  <div v-if="lastPage > 1" class="flex items-center justify-between px-3 py-2 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-2xl text-xs shadow-sm">
    <span class="text-gray-600 dark:text-gray-400">
      Página {{ currentPage }} de {{ lastPage }} ({{ total }} registros)
    </span>
    <div class="flex items-center gap-1">
      <button
        type="button"
        :disabled="currentPage <= 1"
        @click="emit('page', currentPage - 1)"
        class="px-2.5 py-1 rounded-xl border border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-800 disabled:opacity-40"
      >
        Anterior
      </button>
      <button
        type="button"
        :disabled="currentPage >= lastPage"
        @click="emit('page', currentPage + 1)"
        class="px-2.5 py-1 rounded-xl border border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-800 disabled:opacity-40"
      >
        Siguiente
      </button>
    </div>
  </div>
</template>
