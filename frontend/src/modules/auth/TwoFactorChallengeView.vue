<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import GuestLayout from '@/layouts/GuestLayout.vue';
import ValidationErrors from '@/components/ui/ValidationErrors.vue';
import Button from '@/components/ui/Button.vue';

const router = useRouter();
const auth = useAuthStore();

const recovery = ref(false);
const code = ref('');
const recoveryCode = ref('');
const loading = ref(false);
const errors = ref<Record<string, string[]>>({});

async function handleSubmit() {
  loading.value = true;
  errors.value = {};
  try {
    const challengeToken = sessionStorage.getItem('2fa_challenge_token') || '';
    const { data } = await api.post('/auth/two-factor-challenge', {
      challenge_token: challengeToken,
      code: recovery.value ? undefined : code.value,
      recovery_code: recovery.value ? recoveryCode.value : undefined,
    });
    sessionStorage.removeItem('2fa_challenge_token');
    auth.user = data.user;
    auth.initialized = true;
    router.push('/dashboard');
  } catch (err) {
    errors.value = extractValidationErrors(err);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <GuestLayout>
    <div class="min-h-screen flex flex-col sm:justify-center items-center pt-6 sm:pt-0 bg-gray-100 dark:bg-neutral-950">
      <div class="w-full sm:max-w-md mt-6 px-6 py-4 bg-white dark:bg-neutral-900 shadow-md overflow-hidden sm:rounded-lg border border-gray-200 dark:border-neutral-800">
        <div class="mb-4 text-sm text-gray-600 dark:text-gray-400" v-show="!recovery">
          Por favor confirma el acceso a tu cuenta ingresando el código de autenticación proporcionado por tu aplicación autenticadora.
        </div>

        <div class="mb-4 text-sm text-gray-600 dark:text-gray-400" v-show="recovery">
          Por favor confirma el acceso a tu cuenta ingresando uno de tus códigos de recuperación de emergencia.
        </div>

        <ValidationErrors :errors="errors" />

        <form @submit.prevent="handleSubmit">
          <div class="mt-4" v-show="!recovery">
            <label for="code" class="block font-medium text-sm text-gray-700 dark:text-gray-300">Código</label>
            <input id="code" v-model="code" class="block mt-1 w-full" type="text" inputmode="numeric" autocomplete="one-time-code" />
          </div>

          <div class="mt-4" v-show="recovery">
            <label for="recovery_code" class="block font-medium text-sm text-gray-700 dark:text-gray-300">Código de Recuperación</label>
            <input id="recovery_code" v-model="recoveryCode" class="block mt-1 w-full" type="text" autocomplete="one-time-code" />
          </div>

          <div class="flex items-center justify-end mt-4 gap-3">
            <button
              type="button"
              class="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 underline cursor-pointer"
              @click="recovery = !recovery"
            >
              {{ recovery ? 'Usar un código de autenticación' : 'Usar un código de recuperación' }}
            </button>

            <Button :disabled="loading">{{ loading ? 'Verificando...' : 'Iniciar Sesión' }}</Button>
          </div>
        </form>
      </div>
    </div>
  </GuestLayout>
</template>
