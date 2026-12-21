<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useUiStore } from '@/stores/ui';
import LoadingWeb from '@/components/ui/LoadingWeb.vue';

const ui = useUiStore();
</script>

<template>
  <LoadingWeb
    :show="ui.isGlobalLoading"
    :title="ui.loadingTitle"
    :subtitle="ui.loadingSubtitle"
    :detail="ui.loadingDetail"
  />
  <RouterView />
</template>
