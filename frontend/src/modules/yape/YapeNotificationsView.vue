<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Pagination from '@/components/ui/Pagination.vue';
import { showToast, confirmDialog } from '@/utils/alerts';

const auth = useAuthStore();
const items = ref<any[]>([]);
const search = ref('');
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);

async function load(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/yape-notifications', {
      params: { page: targetPage, search: search.value },
    });
    items.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch(search, () => load(1));

async function remove(item: any) {
  if (!(await confirmDialog('¿Eliminar notificación?'))) return;
  await api.delete(`/yape-notifications/${item.id}`);
  showToast('Notificación eliminada');
  await load(page.value);
}

onMounted(() => load(1));
</script>

<template>
  <AppLayout title="Notificaciones Yape (Webhook)">
    <div class="mb-4 flex justify-between items-center">
      <input v-model="search" type="text" placeholder="Buscar en título o contenido..." class="w-72" />
    </div>

    <div class="w-full block overflow-x-auto">
      <table class="w-full table text-[10px] border-collapse table-default">
        <thead class="bg-neutral-600 text-white">
          <tr>
            <th>ID</th>
            <th>Título</th>
            <th>Contenido</th>
            <th>Fecha</th>
            <th class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="5" class="text-center py-6">Cargando...</td></tr>
          <tr v-for="n in items" :key="n.id">
            <td>{{ n.id }}</td>
            <td class="font-semibold">{{ n.title }}</td>
            <td>{{ n.content }}</td>
            <td>{{ new Date(n.created_at).toLocaleString() }}</td>
            <td class="text-right">
              <button v-if="auth.can('admin.yape.delete')" @click="remove(n)" class="px-2 py-1 rounded bg-red-600 text-white text-[10px]">
                Eliminar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="load" />
    </div>
  </AppLayout>
</template>
