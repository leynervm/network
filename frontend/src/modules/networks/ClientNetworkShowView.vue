<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import SecondaryButton from '@/components/ui/SecondaryButton.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import { showToast, confirmDialog } from '@/utils/alerts';

const route = useRoute();
const networkId = Number(route.params.id);

const network = ref<any>(null);
const recibos = ref<any[]>([]);
const meta = reactive<{ seriepagos: any[]; formapays: any[] }>({ seriepagos: [], formapays: [] });

async function loadData() {
  const [netRes, recRes, metaRes] = await Promise.all([
    api.get(`/networks/${networkId}`),
    api.get('/recibos', { params: { network_id: networkId } }),
    api.get('/recibos/meta'),
  ]);
  network.value = netRes.data.data;
  recibos.value = recRes.data.data;
  meta.seriepagos = metaRes.data.seriepagos || [];
  meta.formapays = metaRes.data.formapays || [];
}

// Single Recibo
const showReciboModal = ref(false);
const reciboForm = reactive({
  month: new Date().toISOString().slice(0, 7),
  seriepago_id: '',
  seriecompleta: '',
  amount: 0,
});
const reciboErrors = ref<Record<string, string[]>>({});

function openReciboModal() {
  reciboForm.month = new Date().toISOString().slice(0, 7);
  reciboForm.amount = Number(network.value?.price || 0);
  reciboForm.seriepago_id = meta.seriepagos[0]?.id ? String(meta.seriepagos[0].id) : '';
  const sp = meta.seriepagos[0];
  reciboForm.seriecompleta = sp ? `${sp.serie}-${sp.contador + 1}` : '';
  reciboErrors.value = {};
  showReciboModal.value = true;
}

function updateSerieCompleta() {
  const sp = meta.seriepagos.find((s) => String(s.id) === String(reciboForm.seriepago_id));
  reciboForm.seriecompleta = sp ? `${sp.serie}-${sp.contador + 1}` : '';
}

async function createRecibo() {
  reciboErrors.value = {};
  try {
    await api.post('/recibos', { ...reciboForm, network_id: networkId });
    showReciboModal.value = false;
    showToast('Recibo generado correctamente');
    await loadData();
  } catch (err) {
    reciboErrors.value = extractValidationErrors(err);
  }
}

// Equipos
const showEquipoModal = ref(false);
const equipoForm = reactive({ descripcion: '', type: 'ALQUILADO', price: 0, mac: '' });
const equipoErrors = ref<Record<string, string[]>>({});

async function createEquipo() {
  equipoErrors.value = {};
  try {
    await api.post(`/networks/${networkId}/equipos`, equipoForm);
    showEquipoModal.value = false;
    showToast('Equipo registrado correctamente');
    await loadData();
  } catch (err) {
    equipoErrors.value = extractValidationErrors(err);
  }
}

async function deleteEquipo(eq: any) {
  if (!(await confirmDialog('¿Eliminar equipo?', eq.descripcion))) return;
  await api.delete(`/networks/equipos/${eq.id}`);
  showToast('Equipo eliminado');
  await loadData();
}

onMounted(loadData);
</script>

<template>
  <AppLayout :title="network ? `Cliente: ${network.client?.name}` : 'Detalle de Servicio'">
    <div class="mb-4">
      <RouterLink to="/dashboard" class="px-3 py-1.5 rounded bg-gray-200 dark:bg-neutral-700 text-xs">
        ← Volver al Dashboard
      </RouterLink>
    </div>

    <div v-if="network" class="space-y-6">
      <div class="bg-white dark:bg-neutral-900 rounded-2xl shadow p-4 border border-gray-200 dark:border-neutral-700 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div>
          <div class="text-gray-500">Cliente</div>
          <div class="font-bold text-sm">{{ network.client?.name }}</div>
          <div>DNI/RUC: {{ network.client?.document }}</div>
        </div>
        <div>
          <div class="text-gray-500">Servicio</div>
          <div class="font-bold">{{ network.type }} ({{ network.code }})</div>
          <div>Precio: S/ {{ Number(network.price).toFixed(2) }}</div>
        </div>
        <div>
          <div class="text-gray-500">Ubicación</div>
          <div>{{ network.ubigeo?.distrito || network.location }}</div>
          <div>{{ network.direccion }}</div>
        </div>
      </div>

      <!-- Recibos del Cliente -->
      <div class="bg-white dark:bg-neutral-900 rounded-2xl shadow p-4 border border-gray-200 dark:border-neutral-700">
        <div class="flex justify-between items-center mb-3">
          <h3 class="text-sm font-bold uppercase">Recibos del Servicio</h3>
          <Button type="button" @click="openReciboModal">+ Generar Recibo</Button>
        </div>
        <table class="w-full text-left table-default text-xs">
          <thead class="bg-gray-100 dark:bg-neutral-800 uppercase text-[10px]">
            <tr>
              <th>Serie</th>
              <th>Mes</th>
              <th>Total</th>
              <th>Estado</th>
              <th class="text-right">Ticket</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in recibos" :key="r.id">
              <td class="font-mono">{{ r.seriecompleta }}</td>
              <td>{{ r.month }}</td>
              <td>S/ {{ Number(r.total).toFixed(2) }}</td>
              <td>{{ r.payment ? 'PAGADO' : 'PENDIENTE' }}</td>
              <td class="text-right">
                <a :href="`/api/recibos/${r.id}/print`" target="_blank" class="px-2 py-1 rounded bg-gray-700 text-white text-[10px]">
                  Imprimir PDF
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Equipos -->
      <div class="bg-white dark:bg-neutral-900 rounded-2xl shadow p-4 border border-gray-200 dark:border-neutral-700">
        <div class="flex justify-between items-center mb-3">
          <h3 class="text-sm font-bold uppercase">Equipos Instalados</h3>
          <Button type="button" @click="showEquipoModal = true">+ Agregar Equipo</Button>
        </div>
        <table class="w-full text-left table-default text-xs">
          <thead class="bg-gray-100 dark:bg-neutral-800 uppercase text-[10px]">
            <tr>
              <th>Descripción</th>
              <th>Tipo</th>
              <th>MAC</th>
              <th>Precio</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="eq in network.equipos" :key="eq.id">
              <td>{{ eq.descripcion }}</td>
              <td>{{ eq.type }}</td>
              <td class="font-mono">{{ eq.mac || '-' }}</td>
              <td>S/ {{ Number(eq.price).toFixed(2) }}</td>
              <td class="text-right">
                <button @click="deleteEquipo(eq)" class="px-2 py-1 rounded bg-red-600 text-white text-[10px]">Eliminar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <DialogModal :show="showReciboModal" @close="showReciboModal = false">
      <template #title>Generar Recibo Individual</template>
      <template #content>
        <div class="space-y-3">
          <div>
            <label class="block mb-1">Mes</label>
            <input v-model="reciboForm.month" type="month" class="w-full" />
            <InputError :messages="reciboErrors.month" />
          </div>
          <div>
            <label class="block mb-1">Serie</label>
            <select v-model="reciboForm.seriepago_id" @change="updateSerieCompleta" class="w-full">
              <option v-for="s in meta.seriepagos" :key="s.id" :value="String(s.id)">{{ s.descripcion }} ({{ s.serie }})</option>
            </select>
          </div>
          <div>
            <label class="block mb-1">Serie Completa</label>
            <input v-model="reciboForm.seriecompleta" type="text" class="w-full" />
            <InputError :messages="reciboErrors.seriecompleta" />
          </div>
          <div>
            <label class="block mb-1">Monto (S/)</label>
            <input v-model="reciboForm.amount" type="number" step="0.01" class="w-full" />
            <InputError :messages="reciboErrors.amount" />
          </div>
        </div>
      </template>
      <template #footer>
        <SecondaryButton @click="showReciboModal = false">Cancelar</SecondaryButton>
        <Button type="button" @click="createRecibo">Generar</Button>
      </template>
    </DialogModal>

    <DialogModal :show="showEquipoModal" @close="showEquipoModal = false">
      <template #title>Agregar Equipo</template>
      <template #content>
        <div class="space-y-3">
          <div>
            <label class="block mb-1">Descripción</label>
            <input v-model="equipoForm.descripcion" type="text" class="w-full" />
            <InputError :messages="equipoErrors.descripcion" />
          </div>
          <div>
            <label class="block mb-1">Tipo</label>
            <select v-model="equipoForm.type" class="w-full">
              <option value="ALQUILADO">ALQUILADO</option>
              <option value="VENDIDO">VENDIDO</option>
            </select>
          </div>
          <div>
            <label class="block mb-1">MAC</label>
            <input v-model="equipoForm.mac" type="text" class="w-full" />
          </div>
          <div>
            <label class="block mb-1">Precio</label>
            <input v-model="equipoForm.price" type="number" step="0.01" class="w-full" />
          </div>
        </div>
      </template>
      <template #footer>
        <SecondaryButton @click="showEquipoModal = false">Cancelar</SecondaryButton>
        <Button type="button" @click="createEquipo">Guardar</Button>
      </template>
    </DialogModal>
  </AppLayout>
</template>
