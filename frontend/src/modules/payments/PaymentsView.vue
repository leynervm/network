<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { api } from '@/api/client';
import AppLayout from '@/layouts/AppLayout.vue';
import Pagination from '@/components/ui/Pagination.vue';

const payments = ref<any[]>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const search = ref('');
const month = ref('');
const loading = ref(false);

async function load(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/payments', {
      params: { page: targetPage, search: search.value, month: month.value },
    });
    payments.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch([search, month], () => load(1));
onMounted(() => load(1));
</script>

<template>
  <AppLayout title="Pagos">
    <div class="mb-4 flex flex-wrap gap-2">
      <input v-model="search" type="text" placeholder="Buscar código transferencia o detalle..." class="w-64" />
      <input v-model="month" type="month" />
    </div>

    <div class="w-full block overflow-x-auto">
      <table class="w-full table text-[10px] border-collapse table-default">
        <thead class="bg-neutral-600 text-white">
          <tr>
            <th>Fecha</th>
            <th>Mes</th>
            <th>Recibo</th>
            <th>Cliente</th>
            <th>Forma de Pago</th>
            <th>Cód. Operación</th>
            <th>Monto</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="7" class="text-center py-6">Cargando...</td></tr>
          <tr v-for="p in payments" :key="p.id">
            <td>{{ new Date(p.date).toLocaleString() }}</td>
            <td>{{ p.month }}</td>
            <td class="font-mono">{{ p.recibo?.seriecompleta || '-' }}</td>
            <td>{{ p.recibo?.client?.name || '-' }}</td>
            <td>{{ p.formapay?.name || '-' }}</td>
            <td class="font-mono">{{ p.codetransferencia || '-' }}</td>
            <td class="font-semibold text-emerald-600">S/ {{ Number(p.amount).toFixed(2) }}</td>
          </tr>
        </tbody>
      </table>
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="load" />
    </div>
  </AppLayout>
</template>
