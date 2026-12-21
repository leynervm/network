import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'welcome', component: () => import('@/modules/welcome/WelcomeView.vue') },
    { path: '/login', name: 'login', component: () => import('@/modules/auth/LoginView.vue'), meta: { guest: true } },
    { path: '/forgot-password', name: 'password.request', component: () => import('@/modules/auth/ForgotPasswordView.vue'), meta: { guest: true } },
    { path: '/reset-password/:token', name: 'password.reset', component: () => import('@/modules/auth/ResetPasswordView.vue'), meta: { guest: true } },
    { path: '/two-factor-challenge', name: 'two-factor.login', component: () => import('@/modules/auth/TwoFactorChallengeView.vue'), meta: { guest: true } },
    { path: '/sistema-suspendido', name: 'system.suspended', component: () => import('@/modules/auth/SistemaSuspendidoView.vue') },

    { path: '/dashboard', name: 'dashboard', component: () => import('@/modules/networks/ClientNetworksView.vue'), meta: { auth: true } },
    { path: '/user/profile', name: 'profile.show', component: () => import('@/modules/auth/ProfileView.vue'), meta: { auth: true } },

    { path: '/admin/olts', name: 'admin.olts', component: () => import('@/modules/olts/OltsView.vue'), meta: { auth: true, permission: 'admin.olts.index' } },
    { path: '/admin/olts/:id/show', name: 'admin.olts.show', component: () => import('@/modules/olts/OltShowView.vue'), meta: { auth: true, permission: 'admin.olts.show' } },
    { path: '/admin/antenas', name: 'admin.antenas', component: () => import('@/modules/antenas/AntenasView.vue'), meta: { auth: true, permission: 'admin.antenas.index' } },
    { path: '/admin/products', name: 'admin.products', component: () => import('@/modules/products/ProductsView.vue'), meta: { auth: true, permission: 'admin.products.index' } },
    { path: '/admin/client-network/:id/show', name: 'admin.network.show', component: () => import('@/modules/networks/ClientNetworkShowView.vue'), meta: { auth: true, permission: 'admin.networks.show' } },
    { path: '/admin/recibos', name: 'admin.recibos', component: () => import('@/modules/recibos/RecibosView.vue'), meta: { auth: true, permission: 'admin.recibos.index' } },
    { path: '/admin/payments', name: 'admin.payments', component: () => import('@/modules/payments/PaymentsView.vue'), meta: { auth: true, permission: 'admin.payments.index' } },
    { path: '/admin/reports', name: 'admin.reports', component: () => import('@/modules/reports/ReportsView.vue'), meta: { auth: true, permission: 'admin.reports.index' } },
    { path: '/admin/whatsapp', name: 'admin.whatsapp', component: () => import('@/modules/whatsapp/WhatsappSettingsView.vue'), meta: { auth: true } },
    { path: '/admin/yape-notifications', name: 'admin.yape.notifications', component: () => import('@/modules/yape/YapeNotificationsView.vue'), meta: { auth: true, permission: 'admin.yape.notifications' } },
    { path: '/admin/users', name: 'admin.users', component: () => import('@/modules/users/UsersView.vue'), meta: { auth: true, permission: 'admin.users.index' } },
    { path: '/admin/roles', name: 'admin.roles', component: () => import('@/modules/users/RolesView.vue'), meta: { auth: true, permission: 'admin.roles.index' } },
    { path: '/admin/permissions', name: 'admin.permissions', component: () => import('@/modules/users/RolesView.vue'), meta: { auth: true, permission: 'admin.roles.index' } },

    { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.initialized) {
    await auth.fetchUser();
  }

  if (to.meta.auth && !auth.isAuthenticated) {
    return { name: 'login' };
  }
  if (to.meta.guest && auth.isAuthenticated) {
    return { name: 'dashboard' };
  }
  if (to.meta.permission && !auth.can(String(to.meta.permission))) {
    return { name: 'dashboard' };
  }
  return true;
});

export default router;
