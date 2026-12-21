<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import SecondaryButton from '@/components/ui/SecondaryButton.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import Pagination from '@/components/ui/Pagination.vue';
import { showToast, showAlert, confirmDialog } from '@/utils/alerts';

const auth = useAuthStore();
const users = ref<any[]>([]);
const rolesList = ref<any[]>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const search = ref('');
const roleFilter = ref('');
const loading = ref(false);

const showModal = ref(false);
const editingId = ref<number | null>(null);
const form = reactive({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  roles: [] as number[],
});
const errors = ref<Record<string, string[]>>({});
const saving = ref(false);

async function loadRoles() {
  const { data } = await api.get('/admin/roles');
  rolesList.value = data.data || [];
}

async function load(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/admin/users', {
      params: { page: targetPage, search: search.value, roleFilter: roleFilter.value },
    });
    users.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch([search, roleFilter], () => load(1));

function openCreate() {
  editingId.value = null;
  Object.assign(form, { name: '', email: '', password: '', password_confirmation: '', roles: [] });
  errors.value = {};
  showModal.value = true;
}

function openEdit(u: any) {
  editingId.value = u.id;
  Object.assign(form, {
    name: u.name,
    email: u.email,
    password: '',
    password_confirmation: '',
    roles: (u.roles || []).map((r: any) => Number(r.id)),
  });
  errors.value = {};
  showModal.value = true;
}

async function save() {
  saving.value = true;
  errors.value = {};
  try {
    if (editingId.value) {
      await api.put(`/admin/users/${editingId.value}`, form);
      showToast('Usuario actualizado correctamente');
    } else {
      await api.post('/admin/users', form);
      showToast('Usuario creado correctamente');
    }
    showModal.value = false;
    await load(page.value);
  } catch (err) {
    errors.value = extractValidationErrors(err);
  } finally {
    saving.value = false;
  }
}

async function remove(u: any) {
  if (!(await confirmDialog('¿Eliminar usuario?', u.email))) return;
  try {
    await api.delete(`/admin/users/${u.id}`);
    showToast('Usuario eliminado correctamente');
    await load(page.value);
  } catch (err: any) {
    showAlert('Error', err.response?.data?.message || 'No se pudo eliminar', 'error');
  }
}

onMounted(async () => {
  await Promise.all([loadRoles(), load(1)]);
});
</script>

<template>
  <AppLayout title="Usuarios">
    <div class="flex flex-wrap justify-between items-center gap-2 mb-4">
      <Button v-if="auth.can('admin.users.create')" type="button" @click="openCreate">+ Nuevo Usuario</Button>
      <div class="flex gap-2">
        <input v-model="search" type="text" placeholder="Buscar nombre o email..." />
        <select v-model="roleFilter">
          <option value="">Todos los roles</option>
          <option v-for="r in rolesList" :key="r.id" :value="r.name">{{ r.name }}</option>
        </select>
      </div>
    </div>

    <div class="w-full block overflow-x-auto">
      <table class="w-full table text-[10px] border-collapse table-default">
        <thead class="bg-neutral-600 text-white">
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>Roles</th>
            <th class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="5" class="text-center py-6">Cargando...</td></tr>
          <tr v-for="u in users" :key="u.id">
            <td>{{ u.id }}</td>
            <td class="font-semibold">{{ u.name }}</td>
            <td>{{ u.email }}</td>
            <td>
              <span v-for="r in u.roles" :key="r.id" class="px-2 py-0.5 mr-1 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 text-[10px]">
                {{ r.name }}
              </span>
            </td>
            <td class="text-right space-x-1">
              <button v-if="auth.can('admin.users.edit')" @click="openEdit(u)" class="px-2 py-1 rounded bg-amber-500 text-white text-[10px]">Editar</button>
              <button v-if="auth.can('admin.users.delete')" @click="remove(u)" class="px-2 py-1 rounded bg-red-600 text-white text-[10px]">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="load" />
    </div>

    <DialogModal :show="showModal" @close="showModal = false">
      <template #title>{{ editingId ? 'Editar Usuario' : 'Crear Usuario' }}</template>
      <template #content>
        <div class="space-y-3">
          <div>
            <label class="block mb-1">Nombre</label>
            <input v-model="form.name" type="text" class="w-full" />
            <InputError :messages="errors.name" />
          </div>
          <div>
            <label class="block mb-1">Email</label>
            <input v-model="form.email" type="email" class="w-full" />
            <InputError :messages="errors.email" />
          </div>
          <div>
            <label class="block mb-1">Contraseña {{ editingId ? '(Opcional)' : '' }}</label>
            <input v-model="form.password" type="password" class="w-full" />
            <InputError :messages="errors.password" />
          </div>
          <div>
            <label class="block mb-1">Confirmar Contraseña</label>
            <input v-model="form.password_confirmation" type="password" class="w-full" />
            <InputError :messages="errors.password_confirmation" />
          </div>
          <div>
            <label class="block mb-1">Roles</label>
            <div class="flex flex-wrap gap-3">
              <label v-for="r in rolesList" :key="r.id" class="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" :value="Number(r.id)" v-model="form.roles" />
                <span>{{ r.name }}</span>
              </label>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <SecondaryButton @click="showModal = false">Cancelar</SecondaryButton>
        <Button type="button" :disabled="saving" @click="save">Guardar</Button>
      </template>
    </DialogModal>
  </AppLayout>
</template>
