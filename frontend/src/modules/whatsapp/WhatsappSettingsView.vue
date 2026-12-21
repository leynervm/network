<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import relativeTime from 'dayjs/plugin/relativeTime';
import { api } from '@/api/client';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import SecondaryButton from '@/components/ui/SecondaryButton.vue';
import InputError from '@/components/ui/InputError.vue';
import { showToast, confirmDialog } from '@/utils/alerts';

dayjs.extend(relativeTime);
dayjs.locale('es');

const status = ref<string>('CONNECTING');
const isConnected = ref(false);
const user = ref<{ id?: string; name?: string; phone?: string } | null>(null);
const qrCode = ref<string | null>(null);
const hasQr = ref(false);
const lastConnectedAt = ref<string | null>(null);
const serviceUrl = ref<string>('http://127.0.0.1:3005');
const message = ref<string>('');
const refreshing = ref(false);
const disconnecting = ref(false);
const sendingTest = ref(false);

const testForm = reactive({
  testPhone: '',
  testMessage: '¡Hola! Este es un mensaje de prueba enviado mediante API WhatsApp.',
});

const formErrors = reactive<{
  testPhone: string[];
  testMessage: string[];
}>({
  testPhone: [],
  testMessage: [],
});

const syncedAgo = computed(() => {
  if (!lastConnectedAt.value) return '';
  return dayjs(lastConnectedAt.value).locale('es').fromNow();
});

let pollTimer: ReturnType<typeof setInterval> | null = null;

async function refreshStatus(silent = false) {
  if (!silent) refreshing.value = true;
  try {
    const { data } = await api.get('/whatsapp/status', {
      headers: silent ? { 'X-Silent-Loading': '1' } : {},
    });
    status.value = data.status || 'OFFLINE';
    isConnected.value = Boolean(data.isConnected);
    user.value = data.user || null;
    hasQr.value = Boolean(data.hasQr);
    qrCode.value = data.qrCode || null;
    lastConnectedAt.value = data.lastConnectedAt || null;
    if (data.serviceUrl) serviceUrl.value = data.serviceUrl;
    message.value = data.message || '';
  } catch {
    status.value = 'OFFLINE';
    isConnected.value = false;
    user.value = null;
    hasQr.value = false;
    qrCode.value = null;
    message.value = 'Sin respuesta del servidor.';
  } finally {
    if (!silent) refreshing.value = false;
  }
}

function startPolling() {
  stopPolling();
  pollTimer = setInterval(() => {
    if (!isConnected.value && status.value !== 'OFFLINE') {
      refreshStatus(true);
    }
  }, 4000);
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function disconnect() {
  if (
    !(await confirmDialog(
      '¿Desea desvincular este WhatsApp?',
      'Deberá volver a escanear el código QR para conectar su dispositivo.'
    ))
  ) {
    return;
  }

  disconnecting.value = true;
  try {
    const { data } = await api.post('/whatsapp/disconnect');
    if (data.success) {
      showToast('Sesión de WhatsApp desvinculada', 'info');
    } else {
      showToast(data.message || 'Error al desvincular', 'error');
    }
    setTimeout(() => refreshStatus(false), 1100);
  } catch (err: any) {
    showToast(err?.response?.data?.message || 'Error al desvincular sesión', 'error');
  } finally {
    disconnecting.value = false;
  }
}

async function resetContactSessions() {
  try {
    const { data } = await api.post('/whatsapp/reset-sessions');
    showToast(data.message || 'Sesiones de contactos restablecidas');
  } catch (err: any) {
    showToast(err?.response?.data?.message || 'Error al restablecer sesiones', 'error');
  }
}

async function sendTest() {
  formErrors.testPhone = [];
  formErrors.testMessage = [];

  const cleanPhone = testForm.testPhone.trim().replace(/\D/g, '');
  if (!testForm.testPhone.trim()) {
    formErrors.testPhone = ['Ingrese el número de teléfono'];
  } else if (cleanPhone.length < 8 || cleanPhone.length > 15) {
    formErrors.testPhone = ['El teléfono debe tener entre 8 y 15 dígitos'];
  }

  if (!testForm.testMessage.trim() || testForm.testMessage.trim().length < 2) {
    formErrors.testMessage = ['Ingrese el mensaje'];
  }

  if (formErrors.testPhone.length || formErrors.testMessage.length) return;

  if (!isConnected.value) {
    showToast('WhatsApp no está conectado', 'warning');
    return;
  }

  sendingTest.value = true;
  try {
    const { data } = await api.post('/whatsapp/send-message', {
      phone: testForm.testPhone.trim(),
      message: testForm.testMessage.trim(),
    });
    if (data.success) {
      showToast('¡Mensaje de prueba enviado con éxito!', 'success');
    } else {
      showToast(data.message || 'Error al enviar mensaje de prueba', 'error');
    }
  } catch (err: any) {
    showToast(err?.response?.data?.message || 'Error al enviar mensaje de prueba', 'error');
  } finally {
    sendingTest.value = false;
  }
}

onMounted(async () => {
  await refreshStatus(false);
  startPolling();
});

onBeforeUnmount(() => {
  stopPolling();
});
</script>

<template>
  <AppLayout title="Vincular WhatsApp (Baileys)">
    <div class="w-full flex flex-col gap-3">
      <!-- Alerta cuando el microservicio está desconectado u offline -->
      <div
        v-if="status === 'OFFLINE'"
        class="w-full p-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200"
      >
        <div class="flex items-start gap-2.5">
          <svg class="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div class="flex-1 space-y-1 text-[11px]">
            <h4 class="font-bold text-xs text-amber-900 dark:text-amber-100">
              Microservicio de WhatsApp no detectado
            </h4>
            <p>
              Sin respuesta en
              <code class="px-1.5 py-0.5 rounded bg-white/70 dark:bg-neutral-900 border border-amber-300 dark:border-amber-700 font-mono text-[10px]">
                {{ serviceUrl }}
              </code>.
            </p>
            <p class="pt-0.5">
              <span class="font-semibold">Windows / Laragon:</span> ejecuta
              <code class="px-1 rounded bg-white/70 dark:bg-neutral-900 font-mono">whatsapp-service/start-dev.bat</code>
              o <code class="px-1 rounded bg-white/70 dark:bg-neutral-900 font-mono">npm start</code> en <code class="px-1 rounded bg-white/70 dark:bg-neutral-900 font-mono">whatsapp-service/</code>.
            </p>
          </div>
          <SecondaryButton type="button" :disabled="refreshing" @click="refreshStatus(false)">
            Reintentar
          </SecondaryButton>
        </div>
      </div>

      <!-- Contenido en 2 columnas -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <!-- Columna 1: Vinculación y Código QR -->
        <div class="lg:col-span-7">
          <div class="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700/60 rounded-2xl shadow-sm p-4 space-y-3">
            <div>
              <h2 class="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-gray-100">
                VINCULACIÓN WHATSAPP
              </h2>
              <p class="text-[11px] text-gray-500 dark:text-gray-400">
                Estado de sesión y código QR de sincronización
              </p>
            </div>

            <!-- Barra superior de estado -->
            <div class="w-full flex items-center justify-between pb-2.5 border-b border-gray-200 dark:border-neutral-700/60">
              <div class="flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-gray-100">
                <svg class="size-4 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />
                  <path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />
                </svg>
                <span>Sesión Baileys</span>
              </div>

              <div class="flex items-center gap-2">
                <span
                  v-if="isConnected"
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                >
                  <span class="size-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  CONECTADO
                </span>
                <span
                  v-else-if="status === 'QR_READY'"
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                >
                  <span class="size-1.5 rounded-full bg-blue-500 animate-ping"></span>
                  ESCANEAR QR
                </span>
                <span
                  v-else-if="status === 'CONNECTING'"
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                >
                  CONECTANDO...
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                >
                  {{ status === 'OFFLINE' ? 'OFFLINE' : 'DESCONECTADO' }}
                </span>

                <button
                  type="button"
                  :disabled="refreshing"
                  @click="refreshStatus(false)"
                  class="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-neutral-800 transition"
                  title="Refrescar estado"
                >
                  <svg :class="refreshing ? 'animate-spin' : ''" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.85.83 6.72 2.24L21 8m0-5v5h-5" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- Contenedor del Estado / QR -->
            <div class="w-full flex flex-col items-center justify-center py-3">
              <!-- Estado: Conectado con Éxito -->
              <div v-if="isConnected" class="w-full flex flex-col items-center text-center p-2 gap-2">
                <div class="size-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <svg class="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />
                    <path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />
                  </svg>
                </div>

                <div class="space-y-0.5">
                  <h3 class="text-sm font-bold text-gray-900 dark:text-white">
                    +{{ user?.phone || 'WhatsApp Activo' }}
                  </h3>
                  <p class="text-xs text-gray-600 dark:text-gray-300">
                    {{ user?.name || 'Dispositivo vinculado correctamente' }}
                  </p>
                  <p v-if="lastConnectedAt" class="text-[10px] text-gray-400 dark:text-gray-500">
                    Sincronizado: {{ syncedAgo }}
                  </p>
                </div>

                <div class="pt-2 flex flex-wrap items-center justify-center gap-2">
                  <SecondaryButton type="button" @click="resetContactSessions">
                    Restablecer Signal
                  </SecondaryButton>
                  <SecondaryButton type="button" :disabled="disconnecting" @click="disconnect">
                    {{ disconnecting ? 'Desvinculando...' : 'Desvincular WhatsApp' }}
                  </SecondaryButton>
                </div>
              </div>

              <!-- Estado: QR Listo para Escanear -->
              <div v-else-if="hasQr && qrCode" class="w-full flex flex-col items-center text-center gap-3">
                <div class="p-2 bg-white rounded-2xl shadow-sm border border-gray-200 inline-block">
                  <img :src="qrCode" alt="QR WhatsApp" class="size-52 sm:size-56 object-contain" />
                </div>

                <div class="max-w-xs text-left space-y-1 px-2">
                  <p class="text-xs font-bold text-gray-800 dark:text-gray-100 text-center mb-1">
                    Escanea este código desde WhatsApp:
                  </p>
                  <ol class="text-[11px] text-gray-600 dark:text-gray-400 list-decimal list-inside space-y-0.5">
                    <li>Abre <strong>WhatsApp</strong> en tu teléfono.</li>
                    <li>Ve a <strong>Dispositivos vinculados</strong>.</li>
                    <li>Toca <strong>Vincular un dispositivo</strong>.</li>
                    <li>Apunta tu cámara a este código QR.</li>
                  </ol>
                </div>
              </div>

              <!-- Estado: Offline -->
              <div v-else-if="status === 'OFFLINE'" class="w-full flex flex-col items-center justify-center text-center py-6 gap-2">
                <p class="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Servicio Baileys desconectado
                </p>
                <p class="text-[11px] text-gray-500 dark:text-gray-400 max-w-sm">
                  {{ message }}
                </p>
              </div>

              <!-- Estado: Conectando / Generando QR -->
              <div v-else class="w-full flex flex-col items-center justify-center text-center py-6 gap-2">
                <div class="size-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin"></div>
                <p class="text-xs font-semibold text-gray-800 dark:text-gray-100">
                  Generando código QR...
                </p>
                <p class="text-[11px] text-gray-500 dark:text-gray-400">
                  Conectando con los servidores de WhatsApp Web.
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Columna 2: Prueba de Envío y Detalles -->
        <div class="lg:col-span-5 flex flex-col gap-3">
          <div class="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700/60 rounded-2xl shadow-sm p-4 space-y-3">
            <div>
              <h2 class="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-gray-100">
                MENSAJE DE PRUEBA
              </h2>
              <p class="text-[11px] text-gray-500 dark:text-gray-400">
                Verificar el envío inmediato a un número telefónico
              </p>
            </div>

            <form @submit.prevent="sendTest" class="w-full flex flex-col gap-2.5">
              <div class="w-full">
                <label>Número de Teléfono :</label>
                <input
                  v-model="testForm.testPhone"
                  type="text"
                  class="block w-full mt-1"
                  placeholder="Ej: 999123456 o 51999123456"
                />
                <InputError :messages="formErrors.testPhone" />
              </div>

              <div class="w-full">
                <label>Mensaje :</label>
                <textarea
                  v-model="testForm.testMessage"
                  class="block w-full mt-1"
                  rows="3"
                  placeholder="Escriba el mensaje de prueba..."
                ></textarea>
                <InputError :messages="formErrors.testMessage" />
              </div>

              <div class="w-full flex justify-end pt-1">
                <Button type="submit" :disabled="!isConnected || sendingTest">
                  {{ sendingTest ? 'Enviando...' : 'Enviar Prueba' }}
                </Button>
              </div>
            </form>
          </div>

          <!-- Información Técnica Compacta -->
          <div class="p-3 rounded-2xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700/60 shadow-sm space-y-1.5">
            <h4 class="text-[10px] font-bold uppercase tracking-wider text-gray-800 dark:text-gray-100">
              Información del Servicio
            </h4>
            <div class="text-[10px] font-mono text-gray-600 dark:text-gray-400 space-y-0.5">
              <p><span class="font-semibold text-gray-800 dark:text-gray-200">URL:</span> {{ serviceUrl }}</p>
              <p><span class="font-semibold text-gray-800 dark:text-gray-200">Librería:</span> @whiskeysockets/baileys</p>
              <p><span class="font-semibold text-gray-800 dark:text-gray-200">Estado:</span> {{ status }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>
