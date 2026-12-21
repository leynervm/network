<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import GuestLayout from '@/layouts/GuestLayout.vue';
import ValidationErrors from '@/components/ui/ValidationErrors.vue';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const email = ref('');
const password = ref('');
const remember = ref(false);
const loading = ref(false);
const errors = ref<Record<string, string[]>>({});
const accessError = ref<string>('');
const statusMessage = ref('');

const validationErrorsWithoutAcceso = computed(() => {
  const copy = { ...errors.value };
  delete copy.acceso;
  return copy;
});

onMounted(async () => {
  try {
    const { data } = await api.get<{ hasAccess: boolean; message: string }>('/system-access', {
      headers: { 'X-Silent-Loading': '1' },
    });
    if (!data.hasAccess) {
      accessError.value = data.message;
    }
  } catch {
    // ignore background check error
  }
});

async function handleSubmit() {
  loading.value = true;
  errors.value = {};
  try {
    const { data } = await api.post('/auth/login', {
      email: email.value,
      password: password.value,
      remember: remember.value,
    });

    if (data.two_factor) {
      sessionStorage.setItem('2fa_challenge_token', data.challenge_token);
      router.push('/two-factor-challenge');
      return;
    }

    auth.user = data.user;
    auth.initialized = true;
    router.push('/dashboard');
  } catch (err) {
    const parsed = extractValidationErrors(err);
    if (parsed.acceso?.length) {
      accessError.value = parsed.acceso[0];
    }
    errors.value = parsed;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <GuestLayout>
    <div class="relative min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 bg-neutral-100 dark:bg-neutral-950 transition-colors duration-300">
      <!-- Top Navigation Bar for Guest / Login -->
      <div class="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-3">
        <RouterLink
          to="/"
          class="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors flex items-center gap-1.5 bg-white/80 dark:bg-neutral-900/80 border border-neutral-300 dark:border-neutral-800 px-3 py-1.5 rounded-lg shadow-sm"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Volver</span>
        </RouterLink>

        <button
          @click="ui.toggleDark()"
          type="button"
          aria-label="Alternar tema claro u oscuro"
          class="p-1.5 sm:p-2 rounded-lg bg-white/80 dark:bg-neutral-900/80 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-neutral-800/80 border border-neutral-300 dark:border-neutral-800 transition-all duration-200 focus:outline-none shadow-sm"
        >
          <svg v-if="ui.dark" class="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <svg v-else class="w-4 h-4 text-neutral-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        </button>
      </div>

      <div class="relative w-full max-w-sm">
        <div class="absolute inset-0 bg-neutral-300 dark:bg-neutral-800 rounded-2xl shadow-sm transform -rotate-3 sm:-rotate-4 transition-all duration-300"></div>
        <div class="absolute inset-0 bg-neutral-400 dark:bg-neutral-700 rounded-2xl shadow-sm transform rotate-3 sm:rotate-4 transition-all duration-300"></div>

        <div class="relative w-full rounded-2xl p-5 sm:p-7 bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 shadow-xl transition-colors duration-300">
          <div class="text-center mb-5">
            <div class="w-12 h-12 mx-auto bg-neutral-800 dark:bg-neutral-100 text-white dark:text-neutral-900 p-2.5 rounded-xl shadow-md flex items-center justify-center transition-colors duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6">
                <path d="M9 22L6 15L3 22H9Z" />
                <path d="M18.1917 13.3352C19.4847 14.6282 20.1312 15.2747 19.9778 16.2732C19.9707 16.3193 19.9548 16.3994 19.9437 16.4447C19.7033 17.4259 19.0448 17.6987 17.7276 18.2443C16.5231 18.7432 15.2321 19 13.9283 19C12.6245 19 11.3334 18.7432 10.1289 18.2443C8.92433 17.7453 7.82984 17.014 6.90792 16.0921C5.986 15.1702 5.25468 14.0757 4.75574 12.8711C4.2568 11.6666 4 10.3755 4 9.07173C4 7.76794 4.2568 6.4769 4.75575 5.27235C5.30131 3.95524 5.5741 3.29668 6.55528 3.05633C6.60061 3.04523 6.68071 3.0293 6.72683 3.02221C7.72531 2.86878 8.3718 3.51527 9.66479 4.80826L18.1917 13.3352Z" />
                <circle cx="19" cy="4" r="2" />
                <path d="M12.5 7.13288L17.7134 5.5293L15.8766 10.5293" />
              </svg>
            </div>
            <h2 class="font-bold text-base sm:text-lg text-neutral-800 dark:text-white mt-2.5 tracking-wider uppercase">Iniciar Sesión</h2>
            <p class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">Acceso al Panel de Administración</p>
          </div>

          <!-- ALERTA: Acceso del sistema suspendido / deshabilitado -->
          <div
            v-if="accessError"
            class="mb-4 flex items-start gap-3 p-3.5 rounded-2xl border-2 border-rose-400/80 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:border-rose-700/80 dark:text-rose-100 shadow-md"
          >
            <div class="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 9v4" />
                <path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z" />
                <path d="M12 16h.01" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <h4 class="font-bold text-xs uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Acceso Restringido
              </h4>
              <p class="text-xs font-medium leading-relaxed mt-0.5 break-words">
                {{ accessError }}
              </p>
            </div>
            <button
              type="button"
              @click="accessError = ''"
              class="text-rose-400 hover:text-rose-600 dark:hover:text-rose-200 transition-colors p-0.5 rounded-lg"
              title="Cerrar aviso"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form @submit.prevent="handleSubmit" class="space-y-3.5">
            <div>
              <label for="email" class="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1">E-mail</label>
              <input
                id="email"
                v-model="email"
                type="email"
                placeholder="usuario@dominio.com"
                class="block w-full text-xs sm:text-sm bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-xl px-3.5 py-2.5 focus:border-neutral-500 dark:focus:border-neutral-400 focus:ring-1 focus:ring-neutral-500 transition-colors placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                required
                autofocus
              />
            </div>

            <div>
              <label for="password" class="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider mb-1">Contraseña</label>
              <input
                id="password"
                v-model="password"
                type="password"
                placeholder="••••••••"
                autocomplete="current-password"
                class="block w-full text-xs sm:text-sm bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 rounded-xl px-3.5 py-2.5 focus:border-neutral-500 dark:focus:border-neutral-400 focus:ring-1 focus:ring-neutral-500 transition-colors placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
                required
              />
            </div>

            <div class="flex items-center justify-between pt-1 text-xs">
              <label for="remember_me" class="inline-flex items-center cursor-pointer select-none">
                <input
                  id="remember_me"
                  v-model="remember"
                  type="checkbox"
                  class="rounded border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 bg-neutral-50 dark:bg-neutral-800 focus:ring-neutral-500 dark:focus:ring-neutral-400 focus:ring-offset-0"
                />
                <span class="ml-2 text-neutral-600 dark:text-neutral-400 font-medium">Recordarme</span>
              </label>

              <RouterLink
                to="/forgot-password"
                class="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline decoration-neutral-300 dark:decoration-neutral-700 transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </RouterLink>
            </div>

            <div class="pt-2">
              <ValidationErrors :errors="validationErrorsWithoutAcceso" />

              <div v-if="statusMessage" class="mb-3 font-medium text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                {{ statusMessage }}
              </div>

              <button
                type="submit"
                :disabled="loading"
                class="w-full py-2.5 px-4 rounded-xl bg-neutral-800 dark:bg-neutral-100 hover:bg-neutral-900 dark:hover:bg-white text-white dark:text-neutral-900 font-semibold text-xs sm:text-sm shadow-md hover:shadow-lg transform hover:-translate-y-0.5 focus:outline-none transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{{ loading ? 'Ingresando...' : 'Iniciar Sesión' }}</span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="w-4 h-4">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </GuestLayout>
</template>
