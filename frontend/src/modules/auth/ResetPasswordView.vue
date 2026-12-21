<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import GuestLayout from '@/layouts/GuestLayout.vue';
import ValidationErrors from '@/components/ui/ValidationErrors.vue';
import Button from '@/components/ui/Button.vue';
import { showToast } from '@/utils/alerts';

const route = useRoute();
const router = useRouter();

const token = ref(String(route.params.token || ''));
const email = ref(String(route.query.email || ''));
const password = ref('');
const passwordConfirmation = ref('');
const loading = ref(false);
const errors = ref<Record<string, string[]>>({});

async function handleSubmit() {
  loading.value = true;
  errors.value = {};
  try {
    await api.post('/auth/reset-password', {
      token: token.value,
      email: email.value,
      password: password.value,
      password_confirmation: passwordConfirmation.value,
    });
    showToast('Contraseña restablecida correctamente');
    router.push('/login');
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
        <ValidationErrors :errors="errors" />

        <form @submit.prevent="handleSubmit">
          <div>
            <label for="email" class="block font-medium text-sm text-gray-700 dark:text-gray-300">Email</label>
            <input id="email" v-model="email" class="block mt-1 w-full" type="email" required autofocus />
          </div>

          <div class="mt-4">
            <label for="password" class="block font-medium text-sm text-gray-700 dark:text-gray-300">Contraseña</label>
            <input id="password" v-model="password" class="block mt-1 w-full" type="password" required />
          </div>

          <div class="mt-4">
            <label for="password_confirmation" class="block font-medium text-sm text-gray-700 dark:text-gray-300">Confirmar Contraseña</label>
            <input id="password_confirmation" v-model="passwordConfirmation" class="block mt-1 w-full" type="password" required />
          </div>

          <div class="flex items-center justify-end mt-4">
            <Button :disabled="loading">{{ loading ? 'Guardando...' : 'Restablecer Contraseña' }}</Button>
          </div>
        </form>
      </div>
    </div>
  </GuestLayout>
</template>
