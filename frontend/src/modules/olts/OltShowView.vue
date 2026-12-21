<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import { showToast, showAlert, confirmDialog } from '@/utils/alerts';

const route = useRoute();
const auth = useAuthStore();
const oltId = Number(route.params.id);

const olt = ref<any>(null);
const loading = ref(false);
const selectedPonIdx = ref<number | null>(null);
const selectedFiberIdx = ref<number | null>(null);
const hoveredPon = ref<number | null>(null);
const hoveredFiber = ref<number | null>(null);
const hoveredPortbox = ref<number | null>(null);

function getOltPortInfo(portNum: number) {
  const spliter = olt.value?.spliters?.[portNum - 1];
  const portModel = (olt.value?.ports || []).find((p: any) => Number(p.port_number) === portNum);
  return {
    alias: spliter ? spliter.name : portModel?.alias || null,
    direccion: spliter ? spliter.direccion : portModel?.direccion || null,
  };
}

const selectedSpliter = computed(() => {
  if (selectedPonIdx.value === null || !olt.value?.spliters) return null;
  return olt.value.spliters[selectedPonIdx.value] || null;
});

function getSpliterPortInfo(portNum: number) {
  if (!selectedSpliter.value?.ports) return null;
  return selectedSpliter.value.ports.find((p: any) => Number(p.port_number) === portNum) || null;
}

const selectedBoxnav = computed(() => {
  if (!selectedSpliter.value || selectedFiberIdx.value === null) return null;
  return (
    (selectedSpliter.value.boxnavs || []).find(
      (b: any) => Number(b.splitter_port) === Number(selectedFiberIdx.value) + 1
    ) || null
  );
});

async function loadOlt() {
  loading.value = true;
  try {
    const { data } = await api.get(`/olts/${oltId}`);
    olt.value = data.data;
    if (selectedPonIdx.value === null && olt.value.spliters?.length > 0) {
      selectedPonIdx.value = 0;
    }
  } finally {
    loading.value = false;
  }
}

// Create Spliter
const showSpliterModal = ref(false);
const spliterForm = reactive({ allspliters: false, name: '', code: '', outs: 16 });
const spliterErrors = ref<Record<string, string[]>>({});

async function createSpliter() {
  spliterErrors.value = {};
  try {
    await api.post(`/olts/${oltId}/spliters`, spliterForm);
    showSpliterModal.value = false;
    showToast('Spliter registrado correctamente');
    await loadOlt();
  } catch (err: any) {
    if (err.response?.status === 400) showAlert('Límite alcanzado', err.response.data.message, 'info');
    else spliterErrors.value = extractValidationErrors(err);
  }
}

// Edit Spliter
const showEditSpliterModal = ref(false);
const editSpliterForm = reactive({ id: 0, name: '', direccion: '', outs: 16 });
const editSpliterErrors = ref<Record<string, string[]>>({});

function openEditSpliter(spliter: any) {
  editSpliterForm.id = spliter.id;
  editSpliterForm.name = spliter.name;
  editSpliterForm.direccion = spliter.direccion || '';
  editSpliterForm.outs = spliter.outs;
  editSpliterErrors.value = {};
  showEditSpliterModal.value = true;
}

async function updateSpliter() {
  editSpliterErrors.value = {};
  try {
    await api.put(`/olts/spliters/${editSpliterForm.id}`, editSpliterForm);
    showEditSpliterModal.value = false;
    showToast('Spliter actualizado correctamente');
    await loadOlt();
  } catch (err: any) {
    if (err.response?.status === 400) showAlert('Atención', err.response.data.message, 'info');
    else editSpliterErrors.value = extractValidationErrors(err);
  }
}

async function deleteSpliter(spliter: any) {
  if (!(await confirmDialog('¿Eliminar Splitter?', `Se eliminará ${spliter.name} y sus cajas NAP.`))) return;
  await api.delete(`/olts/spliters/${spliter.id}`);
  showToast('Spliter eliminado correctamente');
  selectedPonIdx.value = null;
  selectedFiberIdx.value = null;
  await loadOlt();
}

// Create Boxnav
const showBoxnavModal = ref(false);
const boxnavForm = reactive({ allports: false, name: '', code: '', outs: 8, selectedPort: null as number | null });
const boxnavErrors = ref<Record<string, string[]>>({});

function openBoxnavModal(portIdx: number | null = null) {
  boxnavForm.selectedPort = portIdx;
  boxnavForm.allports = false;
  boxnavForm.code = '';
  boxnavForm.name = '';
  boxnavForm.outs = 8;
  boxnavErrors.value = {};
  showBoxnavModal.value = true;
}

async function createBoxnav() {
  if (!selectedSpliter.value) return;
  boxnavErrors.value = {};
  try {
    await api.post(`/olts/spliters/${selectedSpliter.value.id}/boxnavs`, {
      ...boxnavForm,
      name: boxnavForm.name || (boxnavForm.code ? `NAP ${boxnavForm.code}` : ''),
    });
    showBoxnavModal.value = false;
    showToast('CAJA NAP registrada correctamente');
    await loadOlt();
  } catch (err: any) {
    if (err.response?.status === 400) showAlert('Atención', err.response.data.message, 'info');
    else boxnavErrors.value = extractValidationErrors(err);
  }
}

// Edit Boxnav
const showEditBoxnavModal = ref(false);
const editBoxnavForm = reactive({ id: 0, name: '', code: '', outs: 8 });
const editBoxnavErrors = ref<Record<string, string[]>>({});

function openEditBoxnav(box: any) {
  editBoxnavForm.id = box.id;
  editBoxnavForm.name = box.name;
  editBoxnavForm.code = box.code;
  editBoxnavForm.outs = box.outs;
  editBoxnavErrors.value = {};
  showEditBoxnavModal.value = true;
}

async function updateBoxnav() {
  editBoxnavErrors.value = {};
  try {
    await api.put(`/olts/boxnavs/${editBoxnavForm.id}`, editBoxnavForm);
    showEditBoxnavModal.value = false;
    showToast('CAJA NAP actualizado correctamente');
    await loadOlt();
  } catch (err: any) {
    editBoxnavErrors.value = extractValidationErrors(err);
  }
}

async function deleteBoxnav(box: any) {
  if (!(await confirmDialog('Desea eliminar caja nap seleccionado ?', 'El registro dejará de estar disponible en la base de datos, incluyendo sus registros vinculados.'))) return;
  await api.delete(`/olts/boxnavs/${box.id}`);
  showToast('Caja NAP eliminado correctamente');
  selectedFiberIdx.value = null;
  await loadOlt();
}

// Add Port to Boxnav
const showAddPortModal = ref(false);
const addPortBoxnavId = ref(0);
const addPortCode = ref('');
const addPortErrors = ref<Record<string, string[]>>({});

function openAddPortModal(boxId: number) {
  addPortBoxnavId.value = boxId;
  addPortCode.value = '';
  addPortErrors.value = {};
  showAddPortModal.value = true;
}

async function saveNewPort() {
  addPortErrors.value = {};
  try {
    await api.post(`/olts/boxnavs/${addPortBoxnavId.value}/ports`, { code: addPortCode.value });
    showAddPortModal.value = false;
    showToast('Puerto CAJA NAP registrado correctamente');
    await loadOlt();
  } catch (err) {
    addPortErrors.value = extractValidationErrors(err);
  }
}

// Port Details Modal
const showPortModal = ref(false);
const portForm = reactive({
  portType: 'boxnav' as 'olt' | 'spliter' | 'boxnav',
  editingId: 0,
  editingNumber: null as number | null,
  editingAlias: '',
  editingDireccion: '',
});

function openEditPortDetails(type: 'olt' | 'spliter' | 'boxnav', id: number, portNum: number | null, alias: string, direccion: string) {
  portForm.portType = type;
  portForm.editingId = id;
  portForm.editingNumber = portNum;
  portForm.editingAlias = alias || '';
  portForm.editingDireccion = direccion || '';
  showPortModal.value = true;
}

async function savePortDetails() {
  await api.put('/olts/port-details', portForm);
  showPortModal.value = false;
  showToast('Detalles de puerto guardados');
  await loadOlt();
}

async function deletePortbox(port: any) {
  if (port.network) {
    showAlert('PUERTO ESTA OCUPADO !', 'El puerto de la caja NAP está vinculado a un cliente', 'info');
    return;
  }
  await api.delete(`/olts/ports/${port.id}`);
  showToast('Eliminado correctamente');
  await loadOlt();
}

function getTooltipPositionStyle(index: number) {
  const mod = (index + 1) % 8;
  if (mod === 1 || mod === 2) return 'left: 0;';
  if (mod === 7 || mod === 0) return 'right: 0;';
  return 'left: 50%; transform: translateX(-50%);';
}

onMounted(loadOlt);
</script>

<template>
  <AppLayout>
    <div v-if="loading && !olt" class="text-center py-8 text-xs text-gray-500">
      Cargando infraestructura OLT...
    </div>

    <div v-else-if="olt">
      <!-- OLT RACK CHASSIS -->
      <div class="bg-gradient-to-b from-[#f9fafb] via-[#f3f4f6] to-[#e5e7eb] dark:from-[#1e2229] dark:via-[#13151a] dark:to-[#1a1d24] border-2 border-gray-300 dark:border-[#2a2e3a] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.7)] transition-all duration-200 overflow-hidden mb-6">
        <!-- Faceplate -->
        <div class="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-[#0f1114] dark:via-[#1a1d24] dark:to-[#0f1114] relative flex items-center justify-between gap-3 flex-wrap px-4 py-2.5 transition-colors duration-200">
          <div class="flex items-center gap-2">
            <RouterLink to="/admin/olts" title="Volver" class="text-gray-500 hover:text-gray-900 dark:hover:text-white mr-1">←</RouterLink>
            <div class="w-2 h-2 rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] dark:from-[#9aa3b0] dark:to-[#4b5563] shadow shrink-0"></div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-4 shrink-0 text-gray-600 dark:text-gray-300">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
            </svg>
            <span class="text-[11px] font-black tracking-widest uppercase text-gray-600 dark:text-gray-300 drop-shadow-[0_0_12px_rgba(255,75,31,0.4)]">
              {{ olt.name }}
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-[.08em] uppercase bg-green-500/10 dark:bg-green-950/50 border border-green-500/30 text-green-600 dark:text-green-400">
              <span class="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              {{ olt.outs }} PORTS
            </span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[7px] text-gray-500 dark:text-neutral-700 tracking-widest hidden sm:block">OLT·RACK·1U</span>
            <div class="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(57,216,115,.8)]"></div>
            <div class="w-2 h-2 rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] dark:from-[#9aa3b0] dark:to-[#4b5563] shadow shrink-0"></div>
          </div>
        </div>

        <!-- Ports Panel -->
        <div class="bg-gray-50 dark:bg-[#0d0f12] p-2 transition-colors duration-200">
          <div class="text-[8px] text-gray-400 dark:text-neutral-600 tracking-widest mb-1 uppercase flex items-center justify-between flex-wrap gap-2">
            <div>
              // PON INTERFACES ──
              <span class="text-gray-500 dark:text-neutral-500">
                {{ selectedPonIdx !== null ? `PUERTO PON ${selectedPonIdx + 1} SELECCIONADO` : 'SELECCIONA UN PUERTO' }}
              </span>
              <span v-if="selectedPonIdx !== null && getOltPortInfo(selectedPonIdx + 1).alias" class="text-blue-600 dark:text-blue-400 font-bold ml-2">
                [ {{ getOltPortInfo(selectedPonIdx + 1).alias }} ]
                <span v-if="getOltPortInfo(selectedPonIdx + 1).direccion" class="text-gray-400 dark:text-neutral-500 font-normal ml-1">
                  - {{ getOltPortInfo(selectedPonIdx + 1).direccion }}
                </span>
              </span>
            </div>
          </div>

          <div class="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-1">
            <div
              v-for="p in olt.outs"
              :key="p"
              @mouseenter="hoveredPon = p"
              @mouseleave="hoveredPon = null"
              @click="selectedPonIdx = selectedPonIdx === p - 1 ? null : p - 1; selectedFiberIdx = null"
              class="pon-card rounded-lg relative group overflow-hidden"
              :class="{
                selected: selectedPonIdx === p - 1,
                'hovered-card-state': hoveredPon === p,
              }"
            >
              <span class="port-title-meta truncate w-full block text-center px-1" :title="getOltPortInfo(p).alias || `PON-${String(p).padStart(2, '0')}`">
                {{ getOltPortInfo(p).alias || `PON-${String(p).padStart(2, '0')}` }}
              </span>
              <div class="jack-hardware-plate mt-0.5">
                <div class="hardware-jack-cavity"><div class="jack-gold-pins"></div></div>
                <div class="jack-status-led" :class="{ 'led-blink-active': selectedPonIdx === p - 1 }"></div>
              </div>
              <span class="font-mono text-[9px] mt-1 text-gray-500 dark:text-gray-400 font-bold">
                {{ selectedPonIdx === p - 1 ? 'ACT' : 'IDL' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="olt.outs - (olt.spliters?.length || 0) > 0 && auth.can('admin.spliters.create')" class="mb-4">
        <Button type="button" @click="showSpliterModal = true">REGISTRAR NUEVO SPLITTER</Button>
      </div>

      <!-- Section Divider -->
      <div class="flex items-center gap-3 my-5 font-mono text-[8px] font-bold tracking-[.15em] uppercase text-gray-400 dark:text-neutral-500">
        <div class="flex-1 h-[1px] bg-gray-300 dark:bg-neutral-800"></div>
        <span>SPLITTERS PLC · CAJAS NAP</span>
        <div class="flex-1 h-[1px] bg-gray-300 dark:bg-neutral-800"></div>
      </div>

      <!-- SPLITTER SECTION -->
      <div v-if="!selectedSpliter" class="bg-white dark:bg-[#0d0f12] border border-dashed border-gray-300 dark:border-[#2a2e3a] rounded-2xl p-7 text-center text-[10px] text-gray-500 dark:text-[#3a3f4a] tracking-[.12em]">
        [ SELECCIONA UN PUERTO PON PARA VER SU SPLITTER ]
      </div>

      <div v-else>
        <div class="bg-gradient-to-b from-[#f9fafb] via-[#f3f4f6] to-[#e5e7eb] dark:from-[#1e2229] dark:via-[#13151a] dark:to-[#1a1d24] border-2 border-gray-300 dark:border-[#2a2e3a] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.7)] overflow-hidden mb-4">
          <!-- Faceplate -->
          <div class="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-[#0f1114] dark:via-[#1a1d24] dark:to-[#0f1114] relative flex items-center justify-between gap-3 flex-wrap px-4 py-2.5">
            <div class="flex items-center gap-2 flex-wrap">
              <div class="w-2 h-2 rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] dark:from-[#9aa3b0] dark:to-[#4b5563] shadow shrink-0"></div>
              <span class="text-[11px] font-black tracking-widest uppercase text-gray-600 dark:text-gray-300">
                {{ selectedSpliter.name }}
              </span>
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-[.08em] uppercase bg-green-50 dark:bg-[#f0c94a]/10 border border-green-200 dark:border-[#f0c94a]/30 text-green-600 dark:text-green-400">
                <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                PLC 1:{{ selectedSpliter.outs }}
              </span>
              <span v-if="selectedSpliter.direccion" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-[.08em] uppercase bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/40 text-blue-600 dark:text-blue-400">
                {{ selectedSpliter.direccion }}
              </span>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-if="(selectedSpliter.boxnavs?.length || 0) < selectedSpliter.outs && auth.can('admin.boxnavs.create')"
                type="button"
                @click="openBoxnavModal(selectedFiberIdx)"
                class="px-2 py-1 rounded text-[9px] font-bold tracking-wider bg-[#39d873]/10 border border-[#39d873]/30 text-[#39d873] hover:bg-[#39d873]/20 transition-colors"
              >
                + NAP
              </button>
              <button
                v-if="auth.can('admin.spliters.edit')"
                type="button"
                @click="openEditSpliter(selectedSpliter)"
                class="p-1.5 rounded bg-white dark:bg-neutral-800/80 border border-gray-300 dark:border-neutral-700 text-[#f0a54a] hover:bg-gray-100 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                </svg>
              </button>
              <button
                v-if="auth.can('admin.spliters.delete')"
                type="button"
                @click="deleteSpliter(selectedSpliter)"
                class="p-1.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-[#e63946] hover:bg-red-100 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3">
                  <path d="M10 12V17" /><path d="M14 12V17" /><path d="M4 7H20" />
                  <path d="M6 10V18C6 19.6569 7.34315 21 9 21H15C16.6569 21 18 19.6569 18 18V10" />
                  <path d="M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5V7H9V5Z" />
                </svg>
              </button>
              <div class="w-2 h-2 rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] dark:from-[#9aa3b0] dark:to-[#4b5563] shadow shrink-0"></div>
            </div>
          </div>

          <!-- Rail -->
          <div class="bg-gray-50 dark:bg-[#0d0f12] p-2">
            <div class="text-[8px] text-gray-400 dark:text-neutral-600 tracking-widest mb-3 uppercase flex items-center justify-between flex-wrap gap-2">
              <div>
                // HILOS DE FIBRA ──
                <span class="text-gray-500 dark:text-neutral-500">
                  {{ selectedFiberIdx !== null ? `HILO ${selectedFiberIdx + 1} SELECCIONADO` : 'SELECCIONA UN HILO' }}
                </span>
                <span v-if="selectedFiberIdx !== null && getSpliterPortInfo(selectedFiberIdx + 1)" class="text-blue-600 dark:text-blue-400 font-bold ml-2">
                  [ {{ getSpliterPortInfo(selectedFiberIdx + 1)?.alias || '' }} ]
                  <span v-if="getSpliterPortInfo(selectedFiberIdx + 1)?.direccion" class="text-gray-400 dark:text-neutral-500 font-normal ml-1">
                    - {{ getSpliterPortInfo(selectedFiberIdx + 1)?.direccion }}
                  </span>
                </span>
              </div>
            </div>

            <div class="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-1">
              <div
                v-for="f in selectedSpliter.outs"
                :key="f"
                @mouseenter="hoveredFiber = f - 1"
                @mouseleave="hoveredFiber = null"
                @click="selectedFiberIdx = selectedFiberIdx === f - 1 ? null : f - 1"
                class="splitter-port rounded-lg relative group overflow-hidden"
                :class="{
                  selected: selectedFiberIdx === f - 1,
                  'hovered-card-state': hoveredFiber === f - 1,
                }"
              >
                <span class="port-title-meta truncate w-full block text-center px-1">
                  {{
                    (selectedSpliter.boxnavs || []).find((b: any) => Number(b.splitter_port) === f)?.name ||
                    getSpliterPortInfo(f)?.alias ||
                    `H-${String(f).padStart(2, '0')}`
                  }}
                </span>
                <div class="jack-hardware-plate mt-0.5">
                  <div class="hardware-jack-cavity"><div class="jack-gold-pins"></div></div>
                  <div
                    class="jack-status-led"
                    :class="{
                      'led-blink-active':
                        selectedFiberIdx === f - 1 ||
                        Boolean((selectedSpliter.boxnavs || []).find((b: any) => Number(b.splitter_port) === f)),
                    }"
                  ></div>
                </div>
                <span class="text-[9px] mt-1 text-gray-500 dark:text-gray-400 font-bold">
                  {{ (selectedSpliter.boxnavs || []).find((b: any) => Number(b.splitter_port) === f) ? 'NAP' : 'LIB' }}
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center px-4 py-2 border-t border-gray-200 dark:border-[#2a2e3a]/40 bg-gray-100 dark:bg-neutral-950/40">
            <span class="text-[7px] text-gray-500 dark:text-neutral-700 tracking-widest uppercase">
              SPLITTER PLC 1:{{ selectedSpliter.outs }} · {{ selectedSpliter.boxnavs?.length || 0 }} NAP REGISTRADAS
            </span>
          </div>
        </div>

        <!-- NAP BOX SECTION -->
        <div v-if="selectedFiberIdx !== null">
          <div class="flex items-center gap-3 my-4 text-[8px] font-bold tracking-[.15em] uppercase text-gray-400 dark:text-neutral-500">
            <div class="flex-1 h-[1px] bg-gray-300 dark:bg-neutral-800"></div>
            <span>CAJA NAP</span>
            <div class="flex-1 h-[1px] bg-gray-300 dark:bg-neutral-800"></div>
          </div>

          <div v-if="!selectedBoxnav" class="bg-white dark:bg-[#0d0f12] border border-dashed border-gray-300 dark:border-[#2a2e3a] rounded-2xl p-7 text-center text-[10px] text-gray-500 dark:text-[#3a3f4a] tracking-[.12em] flex flex-col items-center justify-center gap-3">
            <span>[ NO HAY CAJA NAP EN ESTE HILO ]</span>
            <button
              v-if="(selectedSpliter.boxnavs?.length || 0) < selectedSpliter.outs && auth.can('admin.boxnavs.create')"
              type="button"
              @click="openBoxnavModal(selectedFiberIdx)"
              class="px-2.5 py-1 rounded text-[9px] font-bold tracking-wider bg-[#39d873]/10 border border-[#39d873]/30 text-[#39d873] hover:bg-[#39d873]/20 transition-colors"
            >
              + REGISTRAR CAJA NAP EN ESTE HILO
            </button>
          </div>

          <div v-else class="bg-gradient-to-b from-[#f9fafb] via-[#f3f4f6] to-[#e5e7eb] dark:from-[#1e2229] dark:via-[#13151a] dark:to-[#1a1d24] border-2 border-gray-300 dark:border-[#2a2e3a] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.7)]">
            <!-- Faceplate -->
            <div class="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-[#0f1114] dark:via-[#1a1d24] dark:to-[#0f1114] rounded-t-2xl relative flex items-center justify-between gap-3 flex-wrap px-4 py-2.5">
              <div class="flex items-center gap-2">
                <div class="w-2 h-2 rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] dark:from-[#9aa3b0] dark:to-[#4b5563] shadow shrink-0"></div>
                <span class="text-[11px] font-black tracking-widest uppercase text-gray-600 dark:text-gray-300">
                  {{ selectedBoxnav.name }}
                </span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-[.08em] uppercase bg-emerald-50 dark:bg-[#39d873]/10 border border-emerald-200 dark:border-[#39d873]/30 text-emerald-600 dark:text-[#39d873]">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#39d873] animate-pulse"></span>
                  {{ selectedBoxnav.outs }} PUERTOS
                </span>
              </div>

              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  v-if="(selectedBoxnav.portboxnavs?.length || 0) < selectedBoxnav.outs && auth.can('admin.portboxnavs.edit')"
                  type="button"
                  @click="openAddPortModal(selectedBoxnav.id)"
                  class="px-2 py-1 rounded text-[9px] font-bold tracking-wider bg-[#39d873]/10 border border-[#39d873]/30 text-[#39d873] hover:bg-[#39d873]/20 transition-colors"
                >
                  + PUERTO
                </button>
                <button
                  v-if="auth.can('admin.boxnavs.edit')"
                  type="button"
                  @click="openEditBoxnav(selectedBoxnav)"
                  class="p-1.5 rounded bg-white dark:bg-neutral-800/80 border border-gray-300 dark:border-neutral-700 text-[#f0a54a] hover:bg-gray-100 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                  </svg>
                </button>
                <button
                  v-if="auth.can('admin.boxnavs.delete')"
                  type="button"
                  @click="deleteBoxnav(selectedBoxnav)"
                  class="p-1.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-[#e63946] hover:bg-red-100 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3">
                    <path d="M10 12V17" /><path d="M14 12V17" /><path d="M4 7H20" />
                    <path d="M6 10V18C6 19.6569 7.34315 21 9 21H15C16.6569 21 18 19.6569 18 18V10" />
                    <path d="M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5V7H9V5Z" />
                  </svg>
                </button>
                <div class="w-2 h-2 rounded-full bg-gradient-to-br from-[#e5e7eb] to-[#9ca3af] dark:from-[#9aa3b0] dark:to-[#4b5563] shadow shrink-0"></div>
              </div>
            </div>

            <!-- Rail with RJ45 Jacks + Slide-up Edit + Disconnect + Hover Client Info Tooltip -->
            <div class="bg-gray-50 dark:bg-[#0d0f12] p-2">
              <div class="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-1">
                <div
                  v-for="(portboxnav, pIdx) in selectedBoxnav.portboxnavs"
                  :key="portboxnav.id"
                  class="relative group"
                >
                  <div
                    class="rj45-jack rounded-lg relative group overflow-hidden"
                    :class="{
                      connected: Boolean(portboxnav.network),
                      'hovered-card-state': hoveredPortbox === portboxnav.id,
                    }"
                    @mouseenter="hoveredPortbox = portboxnav.id"
                    @mouseleave="hoveredPortbox = null"
                  >
                    <span
                      class="port-title-meta truncate w-full block text-center px-1"
                      :title="portboxnav.alias || portboxnav.code"
                    >
                      {{ portboxnav.alias || portboxnav.code }}
                    </span>
                    <div class="jack-hardware-plate mt-0.5">
                      <div class="hardware-jack-cavity"><div class="jack-gold-pins"></div></div>
                      <div class="jack-status-led"></div>
                    </div>
                    <span class="text-[9px] mt-1 text-gray-500 dark:text-gray-400 font-bold">
                      {{ portboxnav.network ? 'ACT' : 'LIB' }}
                    </span>

                    <!-- Slide-up Edit Button -->
                    <button
                      type="button"
                      @click.stop="hoveredPortbox = null; openEditPortDetails('boxnav', portboxnav.id, null, portboxnav.alias, portboxnav.direccion)"
                      :class="hoveredPortbox === portboxnav.id ? 'opacity-100 translate-y-[-4px]' : 'opacity-0 translate-y-2 pointer-events-none'"
                      class="absolute bottom-0 left-1/2 -translate-x-1/2 transition-all duration-200 ease-out w-[90%] py-1 rounded-md bg-white dark:bg-neutral-900 border border-orange-500/40 dark:border-orange-500/30 shadow-sm text-center flex items-center justify-center text-orange-600 dark:text-orange-400 hover:scale-105 active:scale-95 cursor-pointer z-20"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                      </svg>
                    </button>
                  </div>

                  <!-- Disconnect / Delete Port Button -->
                  <button
                    type="button"
                    @click="deletePortbox(portboxnav)"
                    class="absolute top-0 right-0 w-4 h-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-[#e63946] text-white text-[8px] font-bold shadow-md hover:bg-red-600 z-10"
                  >
                    ✕
                  </button>

                  <!-- Client Hover Info Tooltip -->
                  <div
                    v-if="portboxnav.network && portboxnav.network.client"
                    class="absolute bottom-full mb-2 w-52 p-2 rounded-2xl shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all z-50 backdrop-blur-md bg-white/95 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 text-left"
                    :style="getTooltipPositionStyle(Number(pIdx))"
                  >
                    <div class="flex items-center gap-1.5 pb-1 mb-1 border-b border-green-600 dark:border-neutral-600">
                      <span class="w-1.5 h-1.5 rounded-full bg-green-600 animate-ping"></span>
                      <span class="text-[8px] font-bold tracking-wider text-green-600">
                        CLIENTE CONECTADO
                      </span>
                    </div>
                    <p class="font-bold text-xs text-gray-900 dark:text-white truncate">
                      {{ portboxnav.network.client.name }}
                    </p>
                    <p class="text-[9px] mt-0.5 text-gray-500 dark:text-gray-400">
                      DOC: <span class="text-gray-900 dark:text-white font-bold">{{ portboxnav.network.client.document }}</span>
                    </p>
                    <p v-if="portboxnav.network.telefono" class="text-[9px] text-gray-500 dark:text-gray-400">
                      TEL: <span class="text-gray-900 dark:text-white font-bold">{{ portboxnav.network.telefono }}</span>
                    </p>
                    <p v-if="portboxnav.alias" class="text-[9px] text-gray-500 dark:text-gray-400">
                      ALIAS: <span class="text-gray-900 dark:text-white font-bold">{{ portboxnav.alias }}</span>
                    </p>
                    <p v-if="portboxnav.direccion" class="text-[9px] text-gray-500 dark:text-gray-400">
                      DIR: <span class="text-gray-900 dark:text-white font-bold">{{ portboxnav.direccion }}</span>
                    </p>
                  </div>
                </div>

                <div v-if="!selectedBoxnav.portboxnavs?.length" class="col-span-full py-4 text-center text-[9px] text-gray-400 dark:text-neutral-600 tracking-widest uppercase">
                  [ SIN PUERTOS NAP CONFIGURADOS ]
                </div>
              </div>
            </div>

            <!-- Bottom Rail -->
            <div class="flex items-center px-4 py-2 border-t border-gray-200 dark:border-[#2a2e3a]/40 bg-gray-100 dark:bg-neutral-950/40 rounded-b-2xl">
              <span class="text-[7px] text-gray-500 dark:text-neutral-700 tracking-widest uppercase">
                CAJA NAP · {{ selectedBoxnav.portboxnavs?.length || 0 }}/{{ selectedBoxnav.outs }} PUERTOS OCUPADOS
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <DialogModal :show="showSpliterModal" max-width="xl" @close="showSpliterModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">AGREGAR SPLITTER</h1>
        <button @click="showSpliterModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="space-y-3">
          <label class="inline-flex items-center gap-2">
            <input v-model="spliterForm.allspliters" type="checkbox" />
            <span>Generar todos los splitters disponibles</span>
          </label>
          <div v-if="!spliterForm.allspliters" class="grid grid-cols-2 gap-2">
            <div>
              <label>Nombre</label>
              <input v-model="spliterForm.name" type="text" class="w-full block" />
              <InputError :messages="spliterErrors.name" />
            </div>
            <div>
              <label>Código</label>
              <input v-model="spliterForm.code" type="text" class="w-full block" />
              <InputError :messages="spliterErrors.code" />
            </div>
          </div>
          <div>
            <label>Salidas</label>
            <input v-model="spliterForm.outs" type="number" min="1" class="w-full block" />
            <InputError :messages="spliterErrors.outs" />
          </div>
        </div>
        <div class="text-end mt-3">
          <Button type="button" @click="createSpliter">REGISTRAR</Button>
        </div>
      </template>
    </DialogModal>

    <DialogModal :show="showEditSpliterModal" max-width="xl" @close="showEditSpliterModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">ACTUALIZAR SPLITER</h1>
        <button @click="showEditSpliterModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="w-full grid grid-cols-1 gap-2">
          <div>
            <label>Descripción</label>
            <input v-model="editSpliterForm.name" type="text" class="w-full block" />
            <InputError :messages="editSpliterErrors.name" />
          </div>
          <div>
            <label>Dirección / Ubicación Específica</label>
            <textarea v-model="editSpliterForm.direccion" class="w-full block" rows="3"></textarea>
          </div>
          <div>
            <label>N° salidas</label>
            <input v-model="editSpliterForm.outs" type="number" min="1" class="w-full block" />
            <InputError :messages="editSpliterErrors.outs" />
          </div>
          <div class="text-end mt-2">
            <Button type="button" @click="updateSpliter">ACTUALIZAR</Button>
          </div>
        </div>
      </template>
    </DialogModal>

    <DialogModal :show="showBoxnavModal" max-width="xl" @close="showBoxnavModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">REGISTRAR CAJA NAP</h1>
        <button @click="showBoxnavModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="w-full grid grid-cols-1 gap-2">
          <div v-if="!boxnavForm.allports">
            <label>Código</label>
            <input v-model="boxnavForm.code" type="text" maxlength="12" class="w-full block" />
            <InputError :messages="boxnavErrors.code" />
          </div>
          <div v-if="!boxnavForm.allports">
            <label>Nombre / Dirección de CAJA NAP</label>
            <input v-model="boxnavForm.name" type="text" class="w-full block" />
            <InputError :messages="boxnavErrors.name" />
          </div>
          <div>
            <label>Puertos</label>
            <input v-model="boxnavForm.outs" type="number" min="1" class="w-full block" />
            <InputError :messages="boxnavErrors.outs" />
          </div>
          <label v-if="boxnavForm.selectedPort === null" class="inline-flex items-center gap-1">
            <input v-model="boxnavForm.allports" type="checkbox" />
            USAR DATOS PARA TODAS LAS CAJAS NAV
          </label>
          <div class="text-end">
            <Button type="button" @click="createBoxnav">REGISTRAR</Button>
          </div>
        </div>
      </template>
    </DialogModal>

    <DialogModal :show="showEditBoxnavModal" max-width="xl" @close="showEditBoxnavModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">ACTUALIZAR CAJA NAP</h1>
        <button @click="showEditBoxnavModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="w-full grid grid-cols-1 gap-2">
          <div>
            <label>Nombre / Dirección de CAJA NAP</label>
            <input v-model="editBoxnavForm.name" type="text" class="w-full block" />
            <InputError :messages="editBoxnavErrors.name" />
          </div>
          <div>
            <label>Código</label>
            <input v-model="editBoxnavForm.code" type="text" maxlength="12" class="w-full block" />
            <InputError :messages="editBoxnavErrors.code" />
          </div>
          <div>
            <label>Puertos</label>
            <input v-model="editBoxnavForm.outs" type="number" min="1" class="w-full block" />
            <InputError :messages="editBoxnavErrors.outs" />
          </div>
          <div class="text-end">
            <Button type="button" @click="updateBoxnav">ACTUALIZAR</Button>
          </div>
        </div>
      </template>
    </DialogModal>

    <DialogModal :show="showAddPortModal" max-width="xl" @close="showAddPortModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">REGISTRAR PUERTO NAP</h1>
        <button @click="showAddPortModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="w-full grid grid-cols-1 gap-2">
          <div>
            <label>Código Puerto</label>
            <input v-model="addPortCode" type="text" maxlength="12" class="w-full block" />
            <InputError :messages="addPortErrors.code" />
          </div>
          <div class="text-end">
            <Button type="button" @click="saveNewPort">REGISTRAR</Button>
          </div>
        </div>
      </template>
    </DialogModal>

    <DialogModal :show="showPortModal" max-width="xl" @close="showPortModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px] uppercase">EDITAR DETALLES DE PUERTO / HILO</h1>
        <button @click="showPortModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="w-full grid grid-cols-1 gap-3">
          <div>
            <label>Alias / Nombre</label>
            <input v-model="portForm.editingAlias" type="text" placeholder="Ej. TRONCAL PRINCIPAL A" class="w-full block" />
          </div>
          <div>
            <label>Dirección / Ubicación Específica</label>
            <textarea v-model="portForm.editingDireccion" placeholder="Ej. POSTE 4, ESQUINA AV. BRASIL" class="w-full block" rows="3"></textarea>
          </div>
          <div class="text-end">
            <Button type="button" @click="savePortDetails">GUARDAR</Button>
          </div>
        </div>
      </template>
    </DialogModal>
  </AppLayout>
</template>
