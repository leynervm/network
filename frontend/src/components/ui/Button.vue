<script setup lang="ts">
defineProps<{
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}>();
</script>

<template>
  <button
    :type="type ?? 'submit'"
    :disabled="disabled"
    class="inline-flex items-center justify-center p-2 bg-gray-800 dark:bg-neutral-700 border border-transparent rounded-xl font-semibold text-[10px] text-white uppercase tracking-widest hover:bg-gray-700 dark:hover:bg-neutral-600 focus:bg-gray-700 active:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-25 disabled:ring-0 transition ease-in-out duration-150"
  >
    <slot />
  </button>
</template>
