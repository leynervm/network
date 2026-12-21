<script setup lang="ts">
defineProps<{
  messages?: string[];
}>();
</script>

<template>
  <p v-if="messages && messages.length" class="text-xs text-red-600 dark:text-red-400 mt-1">
    {{ messages[0] }}
  </p>
</template>
