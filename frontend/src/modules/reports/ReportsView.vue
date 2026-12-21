<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '@/api/client';
import AppLayout from '@/layouts/AppLayout.vue';

const activeTab = ref<'networks' | 'payments' | 'recibos'>('networks');
const networksData = ref<any[]>([]);
const paymentsData = ref<any[]>([]);
const paymentsTotal = ref('0.00');
const recibosData = ref<any[]>([]);
const recibosTotal = ref('0.00');

async function loadReports() {
  const [nRes, pRes, rRes] = await Promise.all([
    api.get('/reports/networks'),
    api.get('/reports/payments'),
    api.get('/reports/recibos'),
  ]);
  networksData.value = nRes.data.data || [];
  paymentsData.value = pRes.data.data || [];
  paymentsTotal.value = pRes.data.total_amount || '0.00';
  recibosData.value = rRes.data.data || [];
  recibosTotal.value = rRes.data.total_amount || '0.00';
}

onMounted(loadReports);
</script>

<template>
  <AppLayout title="Reportes">
    <div class="flex gap-2 mb-4">
      <button @click="activeTab = 'networks'" class="px-3 py-1.5 rounded text-xs font-semibold" :class="activeTab === 'networks' ? 'bg-neutral-800 text-white' : 'bg-white dark:bg-neutral-900'">
        Redes ({{ networksData.length }})
      </button>
      <button @click="activeTab = 'payments'" class="px-3 py-1.5 rounded text-xs font-semibold" :class="activeTab === 'payments' ? 'bg-neutral-800 text-white' : 'bg-white dark:bg-neutral-900'">
        Pagos (S/ {{ paymentsTotal }})
      </button>
      <button @click="activeTab = 'recibos'" class="px-3 py-1.5 rounded text-xs font-semibold" :class="activeTab === 'recibos' ? 'bg-neutral-800 text-white' : 'bg-white dark:bg-neutral-900'">
        Recibos (S/ {{ recibosTotal }})
      </button>
    </div>

    <div v-if="activeTab === 'networks'" class="bg-white dark:bg-neutral-900 rounded-lg shadow p-4 border border-gray-200 dark:border-neutral-700 overflow-x-auto">
      <table class="w-full text-left table-default text-xs">
        <thead class="bg-gray-100 dark:bg-neutral-800 uppercase text-[10px]">
          <tr><th>Código</th><th>Cliente</th><th>Tipo</th><th>Precio</th><th>Estado</th></tr>
        </thead>
        <tbody>
          <tr v-for="n in networksData" :key="n.id">
            <td>{{ n.code }}</td>
            <td>{{ n.client?.name }}</td>
            <td>{{ n.type }}</td>
            <td>S/ {{ Number(n.price).toFixed(2) }}</td>
            <td>{{ n.status === '0' ? 'ACTIVO' : 'SUSPENDIDO' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else-if="activeTab === 'payments'" class="bg-white dark:bg-neutral-900 rounded-lg shadow p-4 border border-gray-200 dark:border-neutral-700 overflow-x-auto">
      <table class="w-full text-left table-default text-xs">
        <thead class="bg-gray-100 dark:bg-neutral-800 uppercase text-[10px]">
          <tr><th>Fecha</th><th>Mes</th><th>Forma</th><th>Monto</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in paymentsData" :key="p.id">
            <td>{{ new Date(p.date).toLocaleDateString() }}</td>
            <td>{{ p.month }}</td>
            <td>{{ p.formapay?.name }}</td>
            <td>S/ {{ Number(p.amount).toFixed(2) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="bg-white dark:bg-neutral-900 rounded-lg shadow p-4 border border-gray-200 dark:border-neutral-700 overflow-x-auto">
      <table class="w-full text-left table-default text-xs">
        <thead class="bg-gray-100 dark:bg-neutral-800 uppercase text-[10px]">
          <tr><th>Serie</th><th>Cliente</th><th>Mes</th><th>Total</th></tr>
        </thead>
        <tbody>
          <tr v-for="r in recibosData" :key="r.id">
            <td>{{ r.seriecompleta }}</td>
            <td>{{ r.client?.name }}</td>
            <td>{{ r.month }}</td>
            <td>S/ {{ Number(r.total).toFixed(2) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AppLayout>
</template>
