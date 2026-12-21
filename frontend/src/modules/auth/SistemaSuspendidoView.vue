<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/api/client';
import { useUiStore } from '@/stores/ui';
import GuestLayout from '@/layouts/GuestLayout.vue';

const router = useRouter();
const ui = useUiStore();

const loading = ref(true);
const statusCode = ref<number>(0);
const description = ref<string>(
  'El acceso al sistema se encuentra temporalmente deshabilitado o suspendido. Por favor, comuníquese con el administrador o soporte técnico para restablecer el servicio.'
);

async function checkAccess() {
  loading.value = true;
  try {
    const { data } = await api.get<{
      hasAccess: boolean;
      status: number;
      description: string | null;
      message: string;
    }>('/system-access', {
      headers: { 'X-Silent-Loading': '1' },
    });

    if (data.hasAccess) {
      router.replace('/');
      return;
    }

    statusCode.value = data.status;
    description.value = data.description || data.message || description.value;
  } catch {
    // mantener vista suspendida
  } finally {
    loading.value = false;
  }
}

onMounted(checkAccess);
</script>

<template>
  <GuestLayout>
    <div class="suspended-page" :class="{ 'suspended-dark': ui.dark }">
      <!-- Barra superior minimalista -->
      <header class="w-full px-5 sm:px-8 pt-5 flex items-center justify-end">
        <button
          type="button"
          class="theme-toggle-btn"
          :aria-label="ui.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          :title="ui.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          @click="ui.toggleDark()"
        >
          <svg v-if="ui.dark" width="20" height="20" style="color: #fbbf24;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
          </svg>
          <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </button>
      </header>

      <!-- Tarjeta central minimalista -->
      <main class="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
        <div class="suspended-card">
          <div class="suspended-card-accent"></div>
          <div class="p-7 sm:p-10 text-center">
            <p class="mb-5 text-base sm:text-lg font-bold tracking-widest uppercase suspended-brand">
              ISP NETWORK
            </p>

            <div class="suspended-icon-wrap">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M12 8v4" />
                <path d="M12 16h.01" />
              </svg>
            </div>

            <div class="suspended-badge">
              <span class="suspended-dot"></span>
              <span>{{ statusCode === 2 ? 'Sistema de Baja' : 'Servicio Suspendido' }}</span>
            </div>

            <h1 class="suspended-title">
              Acceso temporalmente restringido
            </h1>

            <p class="suspended-desc">
              {{ description }}
            </p>

            <div class="suspended-divider"></div>

            <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                class="suspended-btn-primary"
                :disabled="loading"
                @click="checkAccess"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
                <span>{{ loading ? 'Verificando...' : 'Reintentar acceso' }}</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <!-- Pie minimalista -->
      <footer class="w-full px-5 pb-5 text-center text-xs suspended-footer">
        <span>&copy; {{ new Date().getFullYear() }} ISP Network</span>
      </footer>
    </div>
  </GuestLayout>
</template>

<style scoped>
.suspended-page {
  --body: #f3f4f6;
  --fondo-minicard: #ffffff;
  --border-minicard: #d1d5db;
  --color-primary: #4b5563;
  --color-title: #1f2937;
  --color-label: #404040;
  --fondo-button: #374151;
  --color-button: #ffffff;
  --fondo-hover-button: #1f2937;
  --color-hover-button: #ffffff;
  --colorsubtitleform: #6b7280;

  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow-x: hidden;
  background-color: var(--body);
  color: var(--color-label);
  background-image:
    radial-gradient(680px circle at 12% 10%, rgba(128, 128, 128, 0.08), transparent 60%),
    radial-gradient(620px circle at 88% 90%, rgba(128, 128, 128, 0.08), transparent 60%);
  transition: background-color 0.25s ease, color 0.25s ease;
}

.suspended-page.suspended-dark {
  --body: #0a0a0a;
  --fondo-minicard: #262626;
  --border-minicard: #404040;
  --color-primary: #9ca3af;
  --color-title: #e5e5e5;
  --color-label: #ffffff;
  --fondo-button: #262626;
  --color-button: #ffffff;
  --fondo-hover-button: #404040;
  --color-hover-button: #ffffff;
  --colorsubtitleform: #9ca3af;
}

.suspended-brand {
  color: var(--color-title);
}

.suspended-footer {
  color: var(--colorsubtitleform);
}

.suspended-card {
  width: 100%;
  max-width: 500px;
  background-color: var(--fondo-minicard);
  border: 1px solid var(--border-minicard);
  border-radius: 28px;
  box-shadow: 0 24px 60px -15px rgba(0, 0, 0, 0.16);
  overflow: hidden;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.suspended-card-accent {
  height: 5px;
  width: 100%;
  background: var(--color-primary);
  background-image: linear-gradient(90deg, var(--color-title), var(--color-primary));
}

.suspended-icon-wrap {
  width: 72px;
  height: 72px;
  margin: 0 auto 22px auto;
  border-radius: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--body);
  border: 1px solid var(--border-minicard);
  color: var(--color-primary);
}

.suspended-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  background-color: var(--body);
  border: 1px solid var(--border-minicard);
  color: var(--color-primary);
  margin-bottom: 16px;
}

.suspended-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background-color: var(--color-primary);
  animation: pulseDot 1.8s infinite ease-in-out;
}

@keyframes pulseDot {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.85);
  }
}

.suspended-title {
  color: var(--color-title);
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.01em;
  margin: 0;
}

.suspended-desc {
  color: var(--color-label);
  font-size: 14px;
  line-height: 1.65;
  margin: 14px auto 0 auto;
  max-width: 400px;
}

.suspended-divider {
  height: 1px;
  width: 72px;
  margin: 26px auto;
  background-color: var(--border-minicard);
}

.suspended-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 24px;
  border-radius: 14px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  background-color: var(--fondo-button);
  color: var(--color-button);
  border: 1px solid var(--border-minicard);
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.suspended-btn-primary:hover:not(:disabled) {
  background-color: var(--fondo-hover-button);
  color: var(--color-hover-button);
  transform: translateY(-1px);
}

.suspended-btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.theme-toggle-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background-color: var(--fondo-minicard);
  border: 1px solid var(--border-minicard);
  color: var(--color-label);
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.theme-toggle-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

@media (max-width: 640px) {
  .suspended-title {
    font-size: 22px;
  }
  .suspended-btn-primary {
    width: 100%;
  }
}
</style>
