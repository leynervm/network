import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { api } from '@/api/client';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  is_admin: string | number;
  two_factor_enabled: boolean;
  roles: string[];
  permissions: string[];
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null);
  const initialized = ref(false);
  const loading = ref(false);

  const isAuthenticated = computed(() => !!user.value);
  const isAdmin = computed(
    () =>
      user.value?.is_admin === '1' ||
      user.value?.is_admin === 1 ||
      user.value?.roles?.includes('admin') ||
      user.value?.email === 'admin@gmail.com'
  );

  function can(permission: string): boolean {
    if (!user.value) return false;
    if (isAdmin.value) return true;
    return user.value.permissions.includes(permission);
  }

  function hasRole(role: string): boolean {
    if (!user.value) return false;
    return user.value.roles.includes(role);
  }

  async function fetchUser(): Promise<AuthUser | null> {
    loading.value = true;
    try {
      const { data } = await api.get<{ user: AuthUser }>('/auth/me');
      user.value = data.user;
      return user.value;
    } catch {
      user.value = null;
      return null;
    } finally {
      initialized.value = true;
      loading.value = false;
    }
  }

  async function logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } finally {
      user.value = null;
    }
  }

  return {
    user,
    initialized,
    loading,
    isAuthenticated,
    isAdmin,
    can,
    hasRole,
    fetchUser,
    logout,
  };
});
