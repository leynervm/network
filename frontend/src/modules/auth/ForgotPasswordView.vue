<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import GuestLayout from '@/layouts/GuestLayout.vue';
import ValidationErrors from '@/components/ui/ValidationErrors.vue';
import Button from '@/components/ui/Button.vue';

const email = ref('');
const loading = ref(false);
const status = ref('');
const devToken = ref('');
const errors = ref<Record<string, string[]>>({});

async function handleSubmit() {
  loading.value = true;
  errors.value = {};
  status.value = '';
  try {
    const { data } = await api.post('/auth/forgot-password', { email: email.value });
    status.value = data.status;
    if (data.reset_token) {
      devToken.value = data.reset_token;
    }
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
        <div class="mb-4 text-sm text-gray-600 dark:text-gray-400">
          ¿Olvidaste tu contraseña? No hay problema. Solo indícanos tu correo electrónico y te enviaremos un enlace para restablecerla.
        </div>

        <div v-if="status" class="mb-4 font-medium text-sm text-green-600 dark:text-green-400">
          {{ status }}
          <div v-if="devToken" class="mt-2">
            <RouterLink :to="`/reset-password/${devToken}?email=${encodeURIComponent(email)}`" class="underline text-indigo-600">
              Ir a restablecer contraseña
            </RouterLink>
          </div>
        </div>

        <ValidationErrors :errors="errors" />

        <form @submit.prevent="handleSubmit">
          <div>
            <label for="email" class="block font-medium text-sm text-gray-700 dark:text-gray-300">Email</label>
            <input id="email" v-model="email" class="block mt-1 w-full" type="email" required autofocus />
          </div>

          <div class="flex items-center justify-between mt-4">
            <RouterLink to="/login" class="text-xs underline text-gray-600 dark:text-gray-400">Volver</RouterLink>
            <Button :disabled="loading">{{ loading ? 'Enviando...' : 'Enviar Enlace' }}</Button>
          </div>
        </form>
      </div>
    </div>
  </GuestLayout>
</template>
