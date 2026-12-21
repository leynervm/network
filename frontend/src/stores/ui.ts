import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export const useUiStore = defineStore('ui', () => {
  const pendingRequests = ref(0);
  const isGlobalLoading = computed(() => pendingRequests.value > 0);

  function startLoading() {
    pendingRequests.value++;
  }

  function stopLoading() {
    if (pendingRequests.value > 0) {
      pendingRequests.value--;
    }
  }
  const dark = ref(
    localStorage.getItem('theme') === 'dark' ||
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  const sidebarOpen = ref(localStorage.getItem('sidebarOpen') !== 'false');
  const mobileOpen = ref(false);

  function applyTheme() {
    if (dark.value) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }

  function toggleDark() {
    dark.value = !dark.value;
    applyTheme();
  }

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value;
    localStorage.setItem('sidebarOpen', String(sidebarOpen.value));
  }

  function toggleMobileSidebar() {
    mobileOpen.value = !mobileOpen.value;
  }

  function closeMobileSidebar() {
    mobileOpen.value = false;
  }

  return {
    dark,
    sidebarOpen,
    mobileOpen,
    isGlobalLoading,
    startLoading,
    stopLoading,
    toggleDark,
    toggleSidebar,
    toggleMobileSidebar,
    closeMobileSidebar,
  };
});
