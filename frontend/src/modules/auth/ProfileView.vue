<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import SecondaryButton from '@/components/ui/SecondaryButton.vue';
import DangerButton from '@/components/ui/DangerButton.vue';
import InputError from '@/components/ui/InputError.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import { showToast, showAlert } from '@/utils/alerts';

const auth = useAuthStore();
const router = useRouter();

// Profile Information
const name = ref(auth.user?.name || '');
const email = ref(auth.user?.email || '');
const profileErrors = ref<Record<string, string[]>>({});
const profileLoading = ref(false);

// Password Update
const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const passwordErrors = ref<Record<string, string[]>>({});
const passwordLoading = ref(false);

// 2FA
const twoFactorQr = ref('');
const twoFactorSecret = ref('');
const twoFactorCode = ref('');
const twoFactorErrors = ref<Record<string, string[]>>({});
const recoveryCodes = ref<string[]>([]);
const showingRecovery = ref(false);
const confirmingTwoFactor = ref(false);

// Browser Sessions
interface BrowserSession {
  id: string;
  ip_address: string;
  user_agent: string;
  is_current_device: boolean;
  last_active: string;
}
const sessions = ref<BrowserSession[]>([]);
const showLogoutModal = ref(false);
const logoutPassword = ref('');
const logoutErrors = ref<Record<string, string[]>>({});

// Delete Account
const showDeleteModal = ref(false);
const deletePassword = ref('');
const deleteErrors = ref<Record<string, string[]>>({});

async function updateProfile() {
  profileLoading.value = true;
  profileErrors.value = {};
  try {
    const { data } = await api.put('/auth/profile', { name: name.value, email: email.value });
    auth.user = data.user;
    showToast('Perfil actualizado correctamente');
  } catch (err) {
    profileErrors.value = extractValidationErrors(err);
  } finally {
    profileLoading.value = false;
  }
}

async function updatePassword() {
  passwordLoading.value = true;
  passwordErrors.value = {};
  try {
    await api.put('/auth/password', {
      current_password: currentPassword.value,
      password: newPassword.value,
      password_confirmation: confirmPassword.value,
    });
    currentPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    showToast('Contraseña actualizada correctamente');
  } catch (err) {
    passwordErrors.value = extractValidationErrors(err);
  } finally {
    passwordLoading.value = false;
  }
}

async function enableTwoFactor() {
  const { data } = await api.post('/auth/two-factor/enable');
  twoFactorQr.value = data.qr_svg;
  twoFactorSecret.value = data.secret;
  recoveryCodes.value = data.recovery_codes;
  confirmingTwoFactor.value = true;
}

async function confirmTwoFactor() {
  twoFactorErrors.value = {};
  try {
    const { data } = await api.post('/auth/two-factor/confirm', { code: twoFactorCode.value });
    confirmingTwoFactor.value = false;
    showingRecovery.value = true;
    recoveryCodes.value = data.recovery_codes;
    await auth.fetchUser();
    showToast('Autenticación de dos factores activada');
  } catch (err) {
    twoFactorErrors.value = extractValidationErrors(err);
  }
}

async function disableTwoFactor() {
  await api.delete('/auth/two-factor');
  twoFactorQr.value = '';
  twoFactorSecret.value = '';
  confirmingTwoFactor.value = false;
  showingRecovery.value = false;
  await auth.fetchUser();
  showToast('2FA desactivado');
}

async function loadRecoveryCodes() {
  const { data } = await api.get('/auth/two-factor/recovery-codes');
  recoveryCodes.value = data.recovery_codes;
  showingRecovery.value = true;
}

async function regenerateRecoveryCodes() {
  const { data } = await api.post('/auth/two-factor/recovery-codes');
  recoveryCodes.value = data.recovery_codes;
  showingRecovery.value = true;
  showToast('Códigos de recuperación regenerados');
}

async function loadSessions() {
  const { data } = await api.get('/auth/sessions');
  sessions.value = data.sessions;
}

async function logoutOtherSessions() {
  logoutErrors.value = {};
  try {
    await api.post('/auth/sessions/logout-others', { password: logoutPassword.value });
    showLogoutModal.value = false;
    logoutPassword.value = '';
    await loadSessions();
    showToast('Otras sesiones cerradas');
  } catch (err) {
    logoutErrors.value = extractValidationErrors(err);
  }
}

async function deleteAccount() {
  deleteErrors.value = {};
  try {
    await api.delete('/auth/account', { data: { password: deletePassword.value } });
    auth.user = null;
    router.push('/login');
  } catch (err: any) {
    if (err.response?.status === 403) {
      showDeleteModal.value = false;
      showAlert('Operación no permitida', err.response.data.message, 'error');
    } else {
      deleteErrors.value = extractValidationErrors(err);
    }
  }
}

onMounted(() => {
  loadSessions();
});
</script>

<template>
  <AppLayout title="Perfil">
    <div class="max-w-7xl mx-auto py-4 sm:px-6 lg:px-8 space-y-6">
      <!-- Profile Information -->
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100">Información del Perfil</h3>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Actualiza la información de tu cuenta y dirección de correo electrónico.
          </p>
        </div>
        <div class="mt-5 md:mt-0 md:col-span-2">
          <form @submit.prevent="updateProfile" class="bg-white dark:bg-neutral-900 shadow sm:rounded-md p-6 border border-gray-200 dark:border-neutral-700 space-y-4">
            <div>
              <label class="block mb-1">Nombre</label>
              <input v-model="name" type="text" class="w-full" required />
              <InputError :messages="profileErrors.name" />
            </div>
            <div>
              <label class="block mb-1">Email</label>
              <input v-model="email" type="email" class="w-full" required />
              <InputError :messages="profileErrors.email" />
            </div>
            <div class="flex justify-end">
              <Button :disabled="profileLoading">Guardar</Button>
            </div>
          </form>
        </div>
      </div>

      <hr class="border-gray-200 dark:border-neutral-700" />

      <!-- Update Password -->
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100">Actualizar Contraseña</h3>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Asegúrate de usar una contraseña larga y aleatoria para mantener tu cuenta segura.
          </p>
        </div>
        <div class="mt-5 md:mt-0 md:col-span-2">
          <form @submit.prevent="updatePassword" class="bg-white dark:bg-neutral-900 shadow sm:rounded-md p-6 border border-gray-200 dark:border-neutral-700 space-y-4">
            <div>
              <label class="block mb-1">Contraseña Actual</label>
              <input v-model="currentPassword" type="password" class="w-full" required />
              <InputError :messages="passwordErrors.current_password" />
            </div>
            <div>
              <label class="block mb-1">Nueva Contraseña</label>
              <input v-model="newPassword" type="password" class="w-full" required />
              <InputError :messages="passwordErrors.password" />
            </div>
            <div>
              <label class="block mb-1">Confirmar Contraseña</label>
              <input v-model="confirmPassword" type="password" class="w-full" required />
              <InputError :messages="passwordErrors.password_confirmation" />
            </div>
            <div class="flex justify-end">
              <Button :disabled="passwordLoading">Guardar</Button>
            </div>
          </form>
        </div>
      </div>

      <hr class="border-gray-200 dark:border-neutral-700" />

      <!-- 2FA -->
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100">Autenticación de Dos Factores</h3>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Añade seguridad adicional a tu cuenta usando autenticación de dos factores (TOTP).
          </p>
        </div>
        <div class="mt-5 md:mt-0 md:col-span-2 bg-white dark:bg-neutral-900 shadow sm:rounded-md p-6 border border-gray-200 dark:border-neutral-700 space-y-4">
          <h4 class="text-sm font-semibold">
            {{
              auth.user?.two_factor_enabled
                ? 'Has habilitado la autenticación de dos factores.'
                : confirmingTwoFactor
                ? 'Termina de habilitar la autenticación de dos factores.'
                : 'No has habilitado la autenticación de dos factores.'
            }}
          </h4>

          <div v-if="twoFactorQr && confirmingTwoFactor" class="space-y-3">
            <p class="text-xs text-gray-600 dark:text-gray-400">
              Escanea el siguiente código QR con tu aplicación autenticadora e ingresa el código generado.
            </p>
            <div class="inline-block p-2 bg-white rounded" v-html="twoFactorQr"></div>
            <p class="text-xs font-mono">Clave: {{ twoFactorSecret }}</p>
            <div class="max-w-xs">
              <label class="block mb-1">Código</label>
              <input v-model="twoFactorCode" type="text" class="w-full" />
              <InputError :messages="twoFactorErrors.code" />
            </div>
            <div class="flex gap-2">
              <Button type="button" @click="confirmTwoFactor">Confirmar</Button>
              <SecondaryButton @click="disableTwoFactor">Cancelar</SecondaryButton>
            </div>
          </div>

          <div v-if="showingRecovery && recoveryCodes.length" class="p-3 bg-gray-100 dark:bg-neutral-800 rounded font-mono text-xs space-y-1">
            <div v-for="rc in recoveryCodes" :key="rc">{{ rc }}</div>
          </div>

          <div class="flex flex-wrap gap-2">
            <Button v-if="!auth.user?.two_factor_enabled && !confirmingTwoFactor" type="button" @click="enableTwoFactor">
              Habilitar
            </Button>
            <template v-if="auth.user?.two_factor_enabled">
              <SecondaryButton v-if="!showingRecovery" @click="loadRecoveryCodes">Mostrar Códigos de Recuperación</SecondaryButton>
              <SecondaryButton v-else @click="regenerateRecoveryCodes">Regenerar Códigos</SecondaryButton>
              <DangerButton @click="disableTwoFactor">Deshabilitar</DangerButton>
            </template>
          </div>
        </div>
      </div>

      <hr class="border-gray-200 dark:border-neutral-700" />

      <!-- Browser Sessions -->
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100">Sesiones del Navegador</h3>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Administra y cierra tus sesiones activas en otros navegadores y dispositivos.
          </p>
        </div>
        <div class="mt-5 md:mt-0 md:col-span-2 bg-white dark:bg-neutral-900 shadow sm:rounded-md p-6 border border-gray-200 dark:border-neutral-700 space-y-4">
          <div v-for="s in sessions" :key="s.id" class="flex items-center justify-between text-xs border-b border-gray-100 dark:border-neutral-800 pb-2">
            <div>
              <div class="font-semibold">{{ s.user_agent }}</div>
              <div class="text-gray-500">
                {{ s.ip_address }} —
                <span v-if="s.is_current_device" class="text-green-500 font-semibold">Este dispositivo</span>
                <span v-else>Última actividad: {{ new Date(s.last_active).toLocaleString() }}</span>
              </div>
            </div>
          </div>
          <Button type="button" @click="showLogoutModal = true">Cerrar otras sesiones de navegador</Button>
        </div>
      </div>

      <hr class="border-gray-200 dark:border-neutral-700" />

      <!-- Delete Account -->
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100">Eliminar Cuenta</h3>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Elimina permanentemente tu cuenta.
          </p>
        </div>
        <div class="mt-5 md:mt-0 md:col-span-2 bg-white dark:bg-neutral-900 shadow sm:rounded-md p-6 border border-gray-200 dark:border-neutral-700">
          <DangerButton @click="showDeleteModal = true">Eliminar Cuenta</DangerButton>
        </div>
      </div>
    </div>

    <!-- Logout Sessions Modal -->
    <DialogModal :show="showLogoutModal" @close="showLogoutModal = false">
      <template #title>Cerrar otras sesiones de navegador</template>
      <template #content>
        <p class="mb-3">Ingresa tu contraseña para confirmar que deseas cerrar las demás sesiones.</p>
        <input v-model="logoutPassword" type="password" placeholder="Contraseña" class="w-full" />
        <InputError :messages="logoutErrors.password" />
      </template>
      <template #footer>
        <SecondaryButton @click="showLogoutModal = false">Cancelar</SecondaryButton>
        <Button type="button" @click="logoutOtherSessions">Confirmar</Button>
      </template>
    </DialogModal>

    <!-- Delete Account Modal -->
    <DialogModal :show="showDeleteModal" @close="showDeleteModal = false">
      <template #title>Eliminar Cuenta</template>
      <template #content>
        <p class="mb-3">¿Estás seguro de eliminar tu cuenta? Ingresa tu contraseña para confirmar.</p>
        <input v-model="deletePassword" type="password" placeholder="Contraseña" class="w-full" />
        <InputError :messages="deleteErrors.password" />
      </template>
      <template #footer>
        <SecondaryButton @click="showDeleteModal = false">Cancelar</SecondaryButton>
        <DangerButton @click="deleteAccount">Eliminar Cuenta</DangerButton>
      </template>
    </DialogModal>
  </AppLayout>
</template>
