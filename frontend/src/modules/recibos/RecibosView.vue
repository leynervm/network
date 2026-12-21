<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import SecondaryButton from '@/components/ui/SecondaryButton.vue';
import DangerButton from '@/components/ui/DangerButton.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import Pagination from '@/components/ui/Pagination.vue';
import { showToast, showAlert, confirmDialog } from '@/utils/alerts';

dayjs.locale('es');
const auth = useAuthStore();
const ui = useUiStore();

const SERVICE_TYPES = [
  'TODOS',
  'CABLE TELEVISIÓN',
  'FIBRA OPTICA',
  'FIBRA OPTICA + CABLE TELEVISIÓN',
  'INTERNET SATELITAL',
];

function formatDate(d: string, fmt = 'DD MMM YYYY') {
  return dayjs(d).locale('es').format(fmt).toUpperCase();
}

function formatMonth(m: string) {
  if (!m) return '';
  return dayjs(`${m}-01`).locale('es').format('MMMM YYYY').toUpperCase();
}

function formatPhone(tel?: string | null) {
  if (!tel) return '';
  return tel.match(/.{1,3}/g)?.join(' ') || tel;
}

const recibos = ref<any[]>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);

const filters = reactive({
  search: '',
  searchmonth: '',
  searchtype: '',
  searchstatus: '',
  searchlocation: '',
  searchuser: auth.user?.id ? String(auth.user.id) : '',
});

const meta = reactive<{
  locations: Array<{ id: number; distrito: string }>;
  users: Array<{ id: number; name: string }>;
  seriepagos: any[];
  formapays: any[];
}>({
  locations: [],
  users: [],
  seriepagos: [],
  formapays: [],
});

async function loadMeta() {
  const { data } = await api.get('/recibos/meta');
  meta.locations = data.locations || [];
  meta.users = data.users || [];
  meta.seriepagos = data.seriepagos || [];
  meta.formapays = data.formapays || [];
}

async function load(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/recibos', { params: { ...filters, page: targetPage } });
    recibos.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch(filters, () => load(1), { deep: true });

// Bulk Create Modal
const showBulkModal = ref(false);
const bulkForm = reactive({
  month: new Date().toISOString().slice(0, 7),
  seriepago_id: '',
  searchuser: auth.user?.id ? String(auth.user.id) : '',
  type: 'TODOS',
  ubigeo_id: '',
  direccion: '',
});
const bulkDirecciones = ref<string[]>([]);
const bulkErrors = ref<Record<string, string[]>>({});
const bulkSaving = ref(false);

async function loadBulkDirecciones() {
  try {
    const { data } = await api.get<{ data: string[] }>('/recibos/bulk-direcciones', {
      params: {
        month: bulkForm.month || undefined,
        searchuser: bulkForm.searchuser || undefined,
        type: bulkForm.type || undefined,
        ubigeo_id: bulkForm.ubigeo_id || undefined,
      },
      headers: { 'X-Silent-Loading': '1' },
    });
    bulkDirecciones.value = data.data || [];
    if (bulkForm.direccion && !bulkDirecciones.value.includes(bulkForm.direccion)) {
      bulkForm.direccion = '';
    }
  } catch {
    bulkDirecciones.value = [];
  }
}

watch(
  [showBulkModal, () => bulkForm.type, () => bulkForm.searchuser, () => bulkForm.ubigeo_id],
  ([open]) => {
    if (open) {
      loadBulkDirecciones();
    }
  }
);

async function submitBulk() {
  bulkSaving.value = true;
  bulkErrors.value = {};
  try {
    await api.post('/recibos/bulk', {
      ...bulkForm,
      ubigeo_id: bulkForm.ubigeo_id || null,
      direccion: bulkForm.direccion || null,
    });
    showBulkModal.value = false;
    bulkForm.direccion = '';
    showToast('Recibos generado correctamente');
    await load(1);
  } catch (err: any) {
    if (err.response?.status === 404) {
      showAlert('No se encontraron resultados', err.response.data.message, 'info');
    } else {
      bulkErrors.value = extractValidationErrors(err);
    }
  } finally {
    bulkSaving.value = false;
  }
}

// Pay Modal (replicating show-recibos.blade.php)
const showPayModal = ref(false);
const payingRecibo = ref<any>(null);
const payForm = reactive({
  formapay_id: '',
  descuento: 0,
  codetransferencia: '',
  detalle: '',
});
const payErrors = ref<Record<string, string[]>>({});
const paySaving = ref(false);

const payTotalComputed = computed(() => {
  if (!payingRecibo.value) return '0.00';
  const base = Number(payingRecibo.value.amount || 0);
  const desc = Number(payForm.descuento || 0);
  return Math.max(0, base - desc).toFixed(2);
});

function openPay(r: any) {
  payingRecibo.value = r;
  payForm.formapay_id = '';
  payForm.descuento = Number(r.descuento || 0);
  payForm.codetransferencia = '';
  payForm.detalle = '';
  payErrors.value = {};
  showPayModal.value = true;
}

async function submitPay() {
  if (!payingRecibo.value) return;
  paySaving.value = true;
  payErrors.value = {};
  try {
    await api.post(`/recibos/${payingRecibo.value.id}/pay`, payForm);
    showPayModal.value = false;
    showToast('Recibo pagado correctamente');
    await load(page.value);
  } catch (err) {
    payErrors.value = extractValidationErrors(err);
  } finally {
    paySaving.value = false;
  }
}

async function anularPago(r: any) {
  if (
    !(await confirmDialog(
      `Eliminar pago del recibo con serie ${r.seriecompleta} ?`,
      'El registro dejará de estar disponible en la base de datos.'
    ))
  ) {
    return;
  }
  await api.delete(`/recibos/${r.id}/payment`);
  showToast('Pago anulado correctamente');
  await load(page.value);
}

async function deleteRecibo(r: any) {
  if (
    !(await confirmDialog(
      `Eliminar recibo con serie ${r.seriecompleta} ?`,
      'El registro dejará de estar disponible en la base de datos.'
    ))
  ) {
    return;
  }
  await api.delete(`/recibos/${r.id}`);
  if (selectedRecibos.value[Number(r.id)]) {
    const next = { ...selectedRecibos.value };
    delete next[Number(r.id)];
    selectedRecibos.value = next;
  }
  showToast('Recibo eliminado correctamente');
  await load(page.value);
}

function printTicket(r: any) {
  window.open(`/api/recibos/${r.id}/print`, '_blank');
}

function downloadExport(kind: 'export-excel' | 'export-pdf') {
  const qs = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== '') as [string, string][]
  ).toString();
  window.open(`/api/recibos/${kind}?${qs}`, '_blank');
}

// ==========================================
// WHATSAPP BAILEYS SERVICE & SHARE MODAL
// ==========================================
const waStatus = reactive<{
  status: string;
  isConnected: boolean;
  user: { id?: string; name?: string; phone?: string } | null;
  message?: string;
}>({
  status: 'DISCONNECTED',
  isConnected: false,
  user: null,
  message: '',
});

const showWaModal = ref(false);
const waTargetRecibo = ref<any>(null);
const waForm = reactive({
  phone: '',
  message: '',
});
const waSending = ref(false);

// ==========================================
// SELECCIÓN Y ENVÍO MASIVO EN COLA WHATSAPP
// ==========================================
const selectedRecibos = ref<Record<number, any>>({});
const bulkWaSending = ref(false);

const selectedList = computed(() => Object.values(selectedRecibos.value));
const selectedCount = computed(() => selectedList.value.length);
const visibleIds = computed(() => recibos.value.map((r) => Number(r.id)));
const allVisibleSelected = computed(
  () => visibleIds.value.length > 0 && visibleIds.value.every((id) => Boolean(selectedRecibos.value[id]))
);
const someVisibleSelected = computed(() => visibleIds.value.some((id) => Boolean(selectedRecibos.value[id])));

function isReciboSelected(id: number) {
  return Boolean(selectedRecibos.value[id]);
}

function toggleSelectRecibo(item: any) {
  const id = Number(item.id);
  const next = { ...selectedRecibos.value };
  if (next[id]) {
    delete next[id];
  } else {
    next[id] = item;
  }
  selectedRecibos.value = next;
}

function toggleSelectAll() {
  const next = { ...selectedRecibos.value };
  if (allVisibleSelected.value) {
    for (const item of recibos.value) {
      delete next[Number(item.id)];
    }
  } else {
    for (const item of recibos.value) {
      next[Number(item.id)] = item;
    }
  }
  selectedRecibos.value = next;
}

function clearSelection() {
  selectedRecibos.value = {};
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendBulkWhatsapp() {
  if (bulkWaSending.value) return;
  const queue = [...selectedList.value];
  if (queue.length === 0) {
    showAlert('Sin selección', 'Marque al menos un recibo para enviar por WhatsApp.', 'info');
    return;
  }

  await fetchWhatsappStatus();
  if (!waStatus.isConnected) {
    await showAlert(
      'WhatsApp no vinculado',
      'Debe vincular su cuenta de WhatsApp desde el módulo WhatsApp (admin/whatsapp) antes de realizar envíos masivos.',
      'warning'
    );
    return;
  }

  const withoutPhoneCount = queue.filter((r) => (r.network?.telefono || '').replace(/\D/g, '').length < 8).length;
  const confirmDetail =
    withoutPhoneCount > 0
      ? `Se enviarán secuencialmente en cola (${queue.length - withoutPhoneCount} con teléfono válido; ${withoutPhoneCount} sin teléfono válido serán omitidos).`
      : `Se enviarán ${queue.length} recibo(s) secuencialmente en cola a los teléfonos registrados.`;

  if (!(await confirmDialog(`¿Enviar ${queue.length} recibo(s) por WhatsApp?`, confirmDetail))) {
    return;
  }

  bulkWaSending.value = true;
  let sentCount = 0;
  const failedList: Array<{ serie: string; client: string; phone: string; reason: string }> = [];
  let abortedDisconnected = false;

  ui.startLoading();
  try {
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      const itemId = Number(item.id);
      const rawPhone = (item.network?.telefono || '').trim();
      const clientName = item.client?.name || 'Cliente';

      ui.setLoadingInfo({
        title: `Enviando recibos por WhatsApp (${i + 1} de ${queue.length})...`,
        subtitle: `${clientName} — Tel: ${rawPhone ? formatPhone(rawPhone) : 'Sin teléfono'}`,
        detail: `Recibo: ${item.seriecompleta}  |  Enviados: ${sentCount}  |  Omitidos/Error: ${failedList.length}`,
      });

      if (!rawPhone || rawPhone.replace(/\D/g, '').length < 8) {
        failedList.push({
          serie: item.seriecompleta,
          client: clientName,
          phone: rawPhone || 'Sin teléfono',
          reason: 'Sin teléfono válido registrado',
        });
        await sleep(150);
        continue;
      }

      try {
        await api.post(
          `/whatsapp/send-recibo/${itemId}`,
          {
            phone: rawPhone,
            message: buildDefaultWaMessage(item),
          },
          {
            headers: { 'X-Silent-Loading': '1' },
          }
        );
        sentCount++;
        if (selectedRecibos.value[itemId]) {
          const next = { ...selectedRecibos.value };
          delete next[itemId];
          selectedRecibos.value = next;
        }
      } catch (err: any) {
        const reason = err?.response?.data?.message || 'Error al enviar el recibo';
        failedList.push({
          serie: item.seriecompleta,
          client: clientName,
          phone: formatPhone(rawPhone),
          reason,
        });

        if (err?.response?.status === 400 && /no est[aá] conectado/i.test(reason)) {
          abortedDisconnected = true;
          break;
        }
      }

      if (i < queue.length - 1) {
        await sleep(800);
      }
    }
  } finally {
    ui.clearLoadingInfo();
    ui.stopLoading();
    bulkWaSending.value = false;
  }

  await fetchWhatsappStatus();

  if (abortedDisconnected) {
    showAlert(
      'WhatsApp desconectado',
      `Se detuvo la cola porque la sesión de WhatsApp se desconectó. Enviados: ${sentCount}. Pendientes/Fallidos: ${failedList.length}.`,
      'warning'
    );
    return;
  }

  if (failedList.length === 0) {
    showAlert(
      'Envío masivo completado',
      `Se enviaron correctamente ${sentCount} recibo(s) por WhatsApp.`,
      'success'
    );
  } else {
    const details = failedList
      .slice(0, 6)
      .map((f) => `• ${f.serie} (${f.client} - ${f.phone}): ${f.reason}`)
      .join('\n');
    const extra = failedList.length > 6 ? `\n...y ${failedList.length - 6} más.` : '';
    showAlert(
      'Envío masivo finalizado con observaciones',
      `Enviados: ${sentCount} | Omitidos/Error: ${failedList.length}\n\n${details}${extra}`,
      sentCount > 0 ? 'warning' : 'error'
    );
  }
}

function buildDefaultWaMessage(r: any) {
  return (
    `*📄 RESUMEN DE COMPROBANTE - RED CENTER*\n\n` +
    `*Cliente:* ${r.client?.name || ''}\n` +
    `*Nro. Recibo:* ${r.seriecompleta}\n` +
    `*Mes de Servicio:* ${formatMonth(r.month)}\n` +
    `*Servicio:* ${r.network?.type || ''}\n` +
    `*Total a Pagar:* S/. ${Number(r.total).toFixed(2)}\n` +
    `*Fecha de Vencimiento:* ${formatDate(r.vencimiento, 'DD/MM/YYYY')}\n\n` +
    `Estimado cliente, le remitimos su recibo de pago. Agradecemos su puntualidad.`
  );
}

function getReciboFilename(r: any) {
  const mmYyyy = dayjs(`${r.month}-01`).format('MMYYYY');
  return `${r.client?.document || 'recibo'}-${mmYyyy}-${r.seriecompleta}.pdf`;
}

async function fetchWhatsappStatus() {
  try {
    const { data } = await api.get('/whatsapp/status', {
      headers: { 'X-Silent-Loading': '1' },
    });
    waStatus.status = data.status || 'DISCONNECTED';
    waStatus.isConnected = Boolean(data.isConnected);
    waStatus.user = data.user || null;
    waStatus.message = data.message || '';
  } catch {
    waStatus.status = 'OFFLINE';
    waStatus.isConnected = false;
    waStatus.user = null;
    waStatus.message = 'Microservicio de WhatsApp no disponible.';
  }
}

watch(showWaModal, (open) => {
  if (open) {
    fetchWhatsappStatus();
  }
});

function openShareWhatsapp(r: any) {
  waTargetRecibo.value = r;
  waForm.phone = r.network?.telefono || '';
  waForm.message = buildDefaultWaMessage(r);
  showWaModal.value = true;
}

async function sendReciboViaBaileys() {
  if (!waTargetRecibo.value) return;
  if (!waForm.phone.trim()) {
    showAlert('Teléfono requerido', 'Ingrese el número de WhatsApp del cliente.', 'warning');
    return;
  }
  waSending.value = true;
  try {
    const { data } = await api.post(`/whatsapp/send-recibo/${waTargetRecibo.value.id}`, {
      phone: waForm.phone.trim(),
      message: waForm.message,
    });
    showWaModal.value = false;
    showToast(data.message || 'Recibo enviado por WhatsApp correctamente');
  } catch (err: any) {
    const msg = err?.response?.data?.message || 'No se pudo enviar el recibo por WhatsApp.';
    showAlert('Error al enviar por WhatsApp', msg, 'error');
    await fetchWhatsappStatus();
  } finally {
    waSending.value = false;
  }
}

async function fallbackShareWhatsappWeb() {
  const r = waTargetRecibo.value;
  if (!r) return;

  const filename = getReciboFilename(r);
  const phone = waForm.phone.trim();
  const messageText = waForm.message;

  try {
    const response = await api.get(`/recibos/${r.id}/print`, { responseType: 'blob' });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const file = new File([blob], filename, { type: 'application/pdf' });
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'Recibo de Pago',
          text: messageText,
          files: [file],
        });
        showWaModal.value = false;
        return;
      } catch (shareErr: any) {
        if (shareErr?.name === 'AbortError') return;
      }
    }

    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);

    if (phone) {
      let waPhone = phone.replace(/\D/g, '');
      if (waPhone.length === 9) waPhone = '51' + waPhone;
      const waMessage = encodeURIComponent(messageText);
      const waUrl = isMobile
        ? `https://api.whatsapp.com/send?phone=${waPhone}&text=${waMessage}`
        : `https://web.whatsapp.com/send?phone=${waPhone}&text=${waMessage}`;
      window.open(waUrl, '_blank');
      showWaModal.value = false;
      showAlert(
        '¡Recibo Descargado!',
        `El archivo ${filename} se descargó correctamente. Se abrió WhatsApp Web para adjuntar o arrastrar el PDF.`,
        'success'
      );
    } else {
      showAlert('Atención', 'El PDF fue descargado. El cliente no tiene teléfono registrado para abrir WhatsApp.', 'info');
    }
  } catch {
    showAlert('Error', 'Hubo un problema al generar o descargar el archivo PDF.', 'error');
  }
}

onMounted(async () => {
  await Promise.all([loadMeta(), load(1), fetchWhatsappStatus()]);
});
</script>

<template>
  <AppLayout>
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div class="flex flex-wrap items-center gap-2">
        <Button v-if="auth.can('admin.recibos.create')" type="button" @click="showBulkModal = true">
          CREAR RECIBO
        </Button>

        <button
          v-if="auth.can('admin.recibos.print')"
          type="button"
          :disabled="selectedCount === 0 || bulkWaSending"
          @click="sendBulkWhatsapp"
          class="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] font-semibold uppercase tracking-widest transition-colors shadow-sm"
          :class="
            selectedCount > 0 && !bulkWaSending
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
              : 'bg-emerald-600/40 text-white/80 cursor-not-allowed'
          "
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" class="size-3.5" viewBox="0 0 16 16">
            <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
          </svg>
          <span>ENVIAR WHATSAPP MASIVO ({{ selectedCount }})</span>
        </button>

        <button
          v-if="selectedCount > 0 && !bulkWaSending"
          type="button"
          @click="clearSelection"
          class="inline-flex items-center px-2.5 py-2 rounded-lg text-[10px] font-semibold uppercase tracking-wider border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          Limpiar ({{ selectedCount }})
        </button>

        <button
          type="button"
          @click="downloadExport('export-excel')"
          class="inline-flex items-center justify-center px-3 py-2 bg-emerald-600 dark:bg-emerald-700 border border-transparent rounded-lg font-semibold text-[10px] text-white uppercase tracking-widest hover:bg-emerald-500 dark:hover:bg-emerald-600 transition-colors gap-1.5 shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          EXCEL
        </button>

        <DangerButton @click="downloadExport('export-pdf')" class="inline-flex items-center justify-center px-3 py-2 gap-1.5 shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-3.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12 3 3m0 0 3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          PDF
        </DangerButton>
      </div>

      <RouterLink
        v-if="auth.can('admin.recibos.print')"
        to="/admin/whatsapp"
        title="Gestionar conexión WhatsApp"
        class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-semibold uppercase tracking-wider border transition-colors shadow-sm"
        :class="
          waStatus.isConnected
            ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
            : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
        "
      >
        <span
          class="w-2 h-2 rounded-full"
          :class="waStatus.isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'"
        ></span>
        <span>
          {{
            waStatus.isConnected
              ? `WhatsApp Conectado (+${waStatus.user?.phone || ''})`
              : waStatus.status === 'QR_READY'
                ? 'Vincular WhatsApp (admin/whatsapp)'
                : waStatus.status === 'OFFLINE'
                  ? 'WhatsApp Gateway Offline'
                  : 'Estado WhatsApp'
          }}
        </span>
      </RouterLink>
    </div>

    <div class="w-full flex flex-wrap gap-2 mb-2">
      <div class="w-full max-w-48">
        <label>Buscar serie recibo</label>
        <input v-model="filters.search" type="text" class="w-full block" />
      </div>
      <div class="w-full max-w-40">
        <label>Filtrar mes</label>
        <input v-model="filters.searchmonth" type="month" class="w-full block" />
      </div>
      <div class="w-full max-w-40">
        <label>Tipo recibo</label>
        <select v-model="filters.searchtype" class="w-full">
          <option value="">SELECCIONAR...</option>
          <option v-for="t in SERVICE_TYPES.slice(1)" :key="t" :value="t">{{ t }}</option>
        </select>
      </div>
      <div class="w-full max-w-40">
        <label>Estado de pago</label>
        <select v-model="filters.searchstatus" class="w-full">
          <option value="">TODOS</option>
          <option value="PAGADO">PAGADO</option>
          <option value="PENDIENTE">PENDIENTE</option>
        </select>
      </div>
      <div class="w-full max-w-48">
        <label>Usuario</label>
        <select v-model="filters.searchuser" class="w-full">
          <option value="">TODOS</option>
          <option v-for="u in meta.users" :key="u.id" :value="String(u.id)">{{ u.name }}</option>
        </select>
      </div>
      <div class="w-full max-w-40">
        <label>Seleccionar Lugar</label>
        <select v-model="filters.searchlocation" class="w-full">
          <option value="">TODOS LOS LUGARES</option>
          <option v-for="l in meta.locations" :key="l.id" :value="String(l.id)">{{ l.distrito }}</option>
        </select>
      </div>
    </div>

    <div class="w-full block overflow-x-auto">
      <table class="w-full table text-[10px] border-collapse table-default">
        <thead class="bg-neutral-600 text-white">
          <tr>
            <th class="w-10 text-center">
              <input
                type="checkbox"
                :checked="allVisibleSelected"
                :indeterminate.prop="someVisibleSelected && !allVisibleSelected"
                :disabled="recibos.length === 0 || bulkWaSending"
                @change="toggleSelectAll"
                title="Marcar / Desmarcar todos"
                class="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </th>
            <th>REGISTRADO</th>
            <th>SERIE</th>
            <th style="min-width: 230px;">CLIENTE</th>
            <th style="min-width: 150px;">SERVICIO</th>
            <th style="min-width: 100px;">MES PAGO</th>
            <th style="min-width: 120px;">SUBTOTAL</th>
            <th>DESCUENTO</th>
            <th>TOTAL</th>
            <th>ESTADO</th>
            <th>PROVEEDOR</th>
            <th>ACCIONES</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="12" class="text-center py-6">Cargando...</td>
          </tr>
          <tr v-else-if="recibos.length === 0">
            <td colspan="12" class="text-center py-6 text-gray-500">No se encontraron recibos</td>
          </tr>
          <tr
            v-for="item in recibos"
            :key="item.id"
            :class="{ 'bg-emerald-50/50 dark:bg-emerald-950/20': isReciboSelected(Number(item.id)) }"
          >
            <td class="text-center align-middle">
              <input
                type="checkbox"
                :checked="isReciboSelected(Number(item.id))"
                :disabled="bulkWaSending"
                @change="toggleSelectRecibo(item)"
                class="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </td>
            <td class="text-center uppercase">
              {{ formatDate(item.date) }}
              <p class="text-[10px] text-red-600">
                VENCE : {{ formatDate(item.vencimiento) }}
              </p>
            </td>
            <td class="text-center">{{ item.seriecompleta }}</td>
            <td>
              <p>{{ item.client?.name }}</p>
              <p>{{ item.client?.document }}</p>
              <p
                v-if="item.network?.telefono"
                class="text-green-600 dark:text-green-500 flex items-center gap-1 font-medium text-[11px] mt-0.5"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-3 h-3">
                  <path
                    fill-rule="evenodd"
                    d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 006.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z"
                    clip-rule="evenodd"
                  />
                </svg>
                {{ formatPhone(item.network.telefono) }}
              </p>
              <p v-if="item.network?.direccion || item.network?.ubigeo" class="text-[10px] text-neutral-600 dark:text-neutral-400">
                <template v-if="item.network?.direccion">{{ item.network.direccion }}</template>
                <template v-if="item.network?.ubigeo">
                  - {{ item.network.ubigeo.distrito }} - {{ item.network.ubigeo.provincia }}
                </template>
              </p>
            </td>
            <td class="text-center uppercase">{{ item.network?.type }}</td>
            <td class="text-center uppercase">{{ formatMonth(item.month) }}</td>
            <td class="text-center">{{ Number(item.amount).toFixed(2) }}</td>
            <td class="text-center">{{ Number(item.descuento).toFixed(2) }}</td>
            <td class="text-center">{{ Number(item.total).toFixed(2) }}</td>
            <td class="text-center align-middle">
              <div class="flex flex-col gap-1 justify-center items-center">
                <span
                  v-if="item.payment"
                  class="bg-green-500 text-white text-[10px] p-1 rounded leading-3"
                >
                  PAGADO
                </span>
                <span
                  v-else
                  class="bg-orange-500 text-white text-[10px] p-1 rounded leading-3"
                >
                  PENDIENTE
                </span>
              </div>
            </td>
            <td class="text-center align-middle">
              <span class="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {{ item.network?.user?.name || '-' }}
              </span>
            </td>
            <td class="text-center align-middle">
              <div class="flex items-center justify-center gap-2">
                <template v-if="auth.can('admin.payments.create')">
                  <DangerButton
                    v-if="item.payment && auth.can('admin.payments.delete')"
                    type="button"
                    @click="anularPago(item)"
                  >
                    ANULAR
                  </DangerButton>
                  <Button
                    v-else-if="!item.payment"
                    type="button"
                    @click="openPay(item)"
                  >
                    PAGAR
                  </Button>
                </template>

                <template v-if="auth.can('admin.recibos.print')">
                  <!-- Compartir / Enviar por WhatsApp -->
                  <button
                    type="button"
                    @click="openShareWhatsapp(item)"
                    title="Compartir por WhatsApp"
                    class="inline-flex items-center justify-center p-1.5 rounded-lg bg-green-50 hover:bg-green-100 dark:bg-green-500/10 dark:hover:bg-green-500/20 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/30 transition-colors shadow-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" class="size-4" viewBox="0 0 16 16">
                      <path
                        d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"
                      />
                    </svg>
                  </button>

                  <!-- Imprimir Recibo -->
                  <button
                    type="button"
                    @click="printTicket(item)"
                    title="Imprimir Recibo"
                    class="inline-flex items-center justify-center p-1.5 rounded-lg bg-white hover:bg-gray-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-black dark:text-white border border-neutral-800 dark:border-neutral-800 transition-colors shadow-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="size-4">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081-.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z" />
                    </svg>
                  </button>
                </template>

                <!-- Eliminar Recibo -->
                <button
                  v-if="auth.can('admin.recibos.delete')"
                  type="button"
                  @click="deleteRecibo(item)"
                  title="Eliminar Recibo"
                  class="inline-flex items-center justify-center p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-neutral-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 transition-colors shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="size-4">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="lastPage > 1" class="sticky bottom-2 z-10 w-full mt-4">
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="load" />
    </div>

    <!-- Bulk Create Modal (replicating create-recibo.blade.php) -->
    <DialogModal :show="showBulkModal" max-width="xl" @close="showBulkModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">GENERAR RECIBO</h1>
        <button @click="showBulkModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke="currentColor" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </template>
      <template #content>
        <form @submit.prevent="submitBulk" class="w-full grid grid-cols-1 gap-2">
          <div>
            <label>Tipo servicio</label>
            <div class="w-full flex flex-wrap gap-2 mt-1">
              <div v-for="t in SERVICE_TYPES" :key="t">
                <input
                  :id="`bulk_type_${t}`"
                  v-model="bulkForm.type"
                  type="radio"
                  name="bulk_type"
                  :value="t"
                  class="hidden peer"
                />
                <label
                  :for="`bulk_type_${t}`"
                  class="inline-flex items-center cursor-pointer px-2.5 py-2 peer-checked:bg-neutral-600 dark:peer-checked:bg-neutral-700 border border-gray-300 dark:border-neutral-700 rounded-lg font-semibold text-[10px] peer-checked:text-white uppercase tracking-widest peer-hover:bg-neutral-500 dark:peer-hover:bg-neutral-600 peer-hover:text-white transition ease-in-out duration-150 text-gray-700 dark:text-gray-300"
                >
                  {{ t }}
                </label>
              </div>
            </div>
            <InputError :messages="bulkErrors.type" />
          </div>

          <div class="w-full">
            <label>Usuario</label>
            <select v-model="bulkForm.searchuser" class="w-full">
              <option value="">SELECCIONAR...</option>
              <option v-for="u in meta.users" :key="u.id" :value="String(u.id)">{{ u.name }}</option>
            </select>
            <InputError :messages="bulkErrors.searchuser" />
          </div>

          <div class="w-full">
            <label>Seleccionar Lugar (Opcional)</label>
            <select v-model="bulkForm.ubigeo_id" class="w-full block rounded-lg border-gray-300 text-xs !p-2">
              <option value="">TODOS LOS LUGARES</option>
              <option v-for="l in meta.locations" :key="l.id" :value="String(l.id)">{{ l.distrito }}</option>
            </select>
          </div>

          <div class="w-full">
            <label>Seleccionar Dirección (Opcional)</label>
            <select v-model="bulkForm.direccion" class="w-full block rounded-lg border-gray-300 text-xs !p-2">
              <option value="">TODAS LAS DIRECCIONES</option>
              <option v-for="dir in bulkDirecciones" :key="dir" :value="dir">{{ dir }}</option>
            </select>
            <InputError :messages="bulkErrors.direccion" />
          </div>

          <div class="w-full">
            <label>Tipo recibo</label>
            <select v-model="bulkForm.seriepago_id" class="w-full block rounded-lg border-gray-300 text-xs !p-2">
              <option value="">SELECCIONAR...</option>
              <option v-for="s in meta.seriepagos" :key="s.id" :value="String(s.id)">{{ s.descripcion }}</option>
            </select>
            <InputError :messages="bulkErrors.seriepago_id" />
          </div>

          <div class="w-full">
            <label>Mes</label>
            <input v-model="bulkForm.month" type="month" class="w-full block rounded-lg text-xs !p-2" />
            <InputError :messages="bulkErrors.month" />
          </div>

          <div class="text-end mt-2">
            <Button type="submit" :disabled="bulkSaving">REGISTRAR</Button>
          </div>
        </form>
      </template>
    </DialogModal>

    <!-- Pay Modal (replicating show-recibos.blade.php) -->
    <DialogModal :show="showPayModal" max-width="md" @close="showPayModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">REGISTRAR PAGO</h1>
        <button @click="showPayModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke="currentColor" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </template>
      <template #content>
        <form @submit.prevent="submitPay" class="w-full grid grid-cols-1 gap-2">
          <div class="w-full grid gap-2 grid-cols-1">
            <div class="w-full">
              <label>Serie recibo</label>
              <p class="border border-gray-300 dark:border-neutral-700 rounded-xl shadow-sm w-full block p-2.5 text-xs">
                {{ payingRecibo?.seriecompleta }}
              </p>
            </div>

            <div class="w-full">
              <label>Importe</label>
              <p class="border border-gray-300 dark:border-neutral-700 rounded-xl shadow-sm w-full block p-2.5 text-xs">
                {{ Number(payingRecibo?.amount || 0).toFixed(2) }}
              </p>
            </div>

            <div class="w-full">
              <label>Descuento</label>
              <input v-model="payForm.descuento" type="number" min="0" step="0.01" class="w-full block" />
              <InputError :messages="payErrors.descuento" />
            </div>

            <div class="w-full">
              <label>Total pagar</label>
              <p class="border border-gray-300 dark:border-neutral-700 rounded-xl shadow-sm w-full block p-2.5 text-xs font-bold">
                {{ payTotalComputed }}
              </p>
            </div>

            <div class="w-full">
              <label>Forma pago</label>
              <select v-model="payForm.formapay_id" class="w-full block rounded-xl border-gray-300">
                <option value="">SELECCIONAR...</option>
                <option v-for="f in meta.formapays" :key="f.id" :value="String(f.id)">{{ f.name }}</option>
              </select>
              <InputError :messages="payErrors.formapay_id" />
            </div>

            <div class="w-full">
              <label>Codigo transferencia</label>
              <input v-model="payForm.codetransferencia" type="text" class="w-full block" />
              <InputError :messages="payErrors.codetransferencia" />
            </div>

            <div class="w-full">
              <label>Detalle</label>
              <input v-model="payForm.detalle" type="text" class="w-full block" />
              <InputError :messages="payErrors.detalle" />
            </div>
          </div>

          <div class="text-end mt-2">
            <Button type="submit" :disabled="paySaving">REGISTRAR</Button>
          </div>
        </form>
      </template>
    </DialogModal>

    <!-- Enviar Recibo por WhatsApp Modal -->
    <DialogModal :show="showWaModal" max-width="lg" @close="showWaModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">
          ENVIAR RECIBO POR WHATSAPP — {{ waTargetRecibo?.seriecompleta || '' }}
        </h1>
        <button @click="showWaModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke="currentColor" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </template>
      <template #content>
        <div class="space-y-3 text-xs">
          <!-- Informational Connection Banner (No QR / Management Controls here) -->
          <div
            class="p-2.5 rounded-xl border"
            :class="
              waStatus.isConnected
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                : waStatus.status === 'OFFLINE'
                  ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-300'
                  : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
            "
          >
            <p class="font-semibold uppercase text-[10px]">
              Estado WhatsApp: {{ waStatus.isConnected ? 'CONECTADO' : waStatus.status }}
            </p>
            <p v-if="waStatus.isConnected && waStatus.user" class="text-[11px] mt-0.5">
              Vinculado como <strong>{{ waStatus.user.name }}</strong> (+{{ waStatus.user.phone }}). El recibo se enviará adjunto en PDF automáticamente.
            </p>
            <p v-else-if="waStatus.status === 'OFFLINE'" class="text-[11px] mt-0.5">
              El microservicio de WhatsApp no está disponible en este momento. Puedes revisar su estado en
              <RouterLink to="/admin/whatsapp" @click="showWaModal = false" class="underline font-semibold">admin/whatsapp</RouterLink>
              o utilizar el envío manual por WhatsApp Web abajo.
            </p>
            <p v-else class="text-[11px] mt-0.5">
              No hay una sesión de WhatsApp vinculada actualmente. Para vincular o gestionar tu cuenta ingresa a
              <RouterLink to="/admin/whatsapp" @click="showWaModal = false" class="underline font-semibold">admin/whatsapp</RouterLink>,
              o utiliza el envío manual por WhatsApp Web abajo.
            </p>
          </div>

          <!-- Send Receipt Form -->
          <div v-if="waTargetRecibo" class="space-y-2.5 pt-1">
            <div>
              <label>Teléfono del Cliente (WhatsApp)</label>
              <input
                v-model="waForm.phone"
                type="text"
                placeholder="Ej: 987654321 o 51987654321"
                class="w-full block mt-0.5"
              />
            </div>

            <div>
              <label>Mensaje adjunto con el PDF ({{ getReciboFilename(waTargetRecibo) }})</label>
              <textarea v-model="waForm.message" rows="6" class="w-full block mt-0.5 text-[11px]"></textarea>
            </div>

            <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
              <SecondaryButton type="button" @click="fallbackShareWhatsappWeb">
                DESCARGAR PDF / WHATSAPP WEB
              </SecondaryButton>
              <Button
                type="button"
                :disabled="!waStatus.isConnected || waSending"
                @click="sendReciboViaBaileys"
                class="!bg-emerald-600 hover:!bg-emerald-700"
              >
                {{ waSending ? 'ENVIANDO PDF...' : 'ENVIAR PDF POR WHATSAPP' }}
              </Button>
            </div>
          </div>
        </div>
      </template>
    </DialogModal>
  </AppLayout>
</template>
