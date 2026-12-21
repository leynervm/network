<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import SecondaryButton from '@/components/ui/SecondaryButton.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import { showToast, showAlert, confirmDialog } from '@/utils/alerts';

const auth = useAuthStore();
const roles = ref<any[]>([]);
const permissions = ref<any[]>([]);
const search = ref('');
const loading = ref(false);

const groupedPermissions = computed(() => {
  const groups: Record<string, any[]> = {};
  for (const p of permissions.value) {
    const key = p.table_name || 'General';
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  }
  return groups;
});

const showModal = ref(false);
const editingId = ref<number | null>(null);
const form = reactive({ name: '', permissions: [] as number[] });
const errors = ref<Record<string, string[]>>({});
const saving = ref(false);

async function load() {
  loading.value = true;
  try {
    const [rRes, pRes] = await Promise.all([
      api.get('/admin/roles', { params: { search: search.value } }),
      api.get('/admin/permissions'),
    ]);
    roles.value = rRes.data.data || [];
    permissions.value = pRes.data.data || [];
  } finally {
    loading.value = false;
  }
}

watch(search, () => load());

function openCreate() {
  editingId.value = null;
  form.name = '';
  form.permissions = [];
  errors.value = {};
  showModal.value = true;
}

function openEdit(r: any) {
  editingId.value = r.id;
  form.name = r.name;
  form.permissions = (r.permissions || []).map((p: any) => Number(p.id));
  errors.value = {};
  showModal.value = true;
}

async function save() {
  saving.value = true;
  errors.value = {};
  try {
    if (editingId.value) {
      await api.put(`/admin/roles/${editingId.value}`, form);
      showToast('Rol actualizado correctamente');
    } else {
      await api.post('/admin/roles', form);
      showToast('Rol creado correctamente');
    }
    showModal.value = false;
    await load();
  } catch (err) {
    errors.value = extractValidationErrors(err);
  } finally {
    saving.value = false;
  }
}

async function remove(r: any) {
  if (!(await confirmDialog('¿Eliminar rol?', r.name))) return;
  try {
    await api.delete(`/admin/roles/${r.id}`);
    showToast('Rol eliminado correctamente');
    await load();
  } catch (err: any) {
    showAlert('Error', err.response?.data?.message || 'No se pudo eliminar', 'error');
  }
}

onMounted(load);
</script>

<template>
  <AppLayout title="Roles y Permisos">
    <div class="flex flex-wrap justify-between items-center gap-2 mb-4">
      <Button v-if="auth.can('admin.roles.create')" type="button" @click="openCreate">+ Nuevo Rol</Button>
      <input v-model="search" type="text" placeholder="Buscar rol..." />
    </div>

    <div class="w-full block overflow-x-auto">
      <table class="w-full table text-[10px] border-collapse table-default">
        <thead class="bg-neutral-600 text-white">
          <tr>
            <th>ID</th>
            <th>Rol</th>
            <th>Permisos</th>
            <th class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="4" class="text-center py-6">Cargando...</td></tr>
          <tr v-for="r in roles" :key="r.id">
            <td>{{ r.id }}</td>
            <td class="font-semibold uppercase">{{ r.name }}</td>
            <td>{{ r.permissions?.length || 0 }} permisos asignados</td>
            <td class="text-right space-x-1">
              <button v-if="auth.can('admin.roles.edit')" @click="openEdit(r)" class="px-2 py-1 rounded bg-amber-500 text-white text-[10px]">Editar</button>
              <button v-if="auth.can('admin.roles.delete') && r.name !== 'admin'" @click="remove(r)" class="px-2 py-1 rounded bg-red-600 text-white text-[10px]">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <DialogModal :show="showModal" max-width="4xl" @close="showModal = false">
      <template #title>{{ editingId ? 'Editar Rol' : 'Nuevo Rol' }}</template>
      <template #content>
        <div class="space-y-4">
          <div>
            <label class="block mb-1">Nombre del Rol</label>
            <input v-model="form.name" type="text" class="w-full" />
            <InputError :messages="errors.name" />
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 max-h-80 overflow-y-auto p-1">
            <div v-for="(perms, table) in groupedPermissions" :key="table" class="border dark:border-neutral-700 rounded p-2">
              <div class="font-bold text-xs mb-1.5 text-indigo-600 dark:text-indigo-400">{{ table }}</div>
              <div class="space-y-1">
                <label v-for="p in perms" :key="p.id" class="flex items-start gap-1.5 text-[11px] cursor-pointer">
                  <input type="checkbox" :value="Number(p.id)" v-model="form.permissions" class="mt-0.5" />
                  <span>{{ p.description || p.name }}</span>
                </label>
              </div>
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
