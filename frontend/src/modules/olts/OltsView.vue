<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import Pagination from '@/components/ui/Pagination.vue';
import { showToast, showAlert, confirmDialog } from '@/utils/alerts';

const auth = useAuthStore();
const olts = ref<any[]>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);

const showModal = ref(false);
const editingId = ref<number | null>(null);
const form = reactive({ name: '', outs: 16 });
const errors = ref<Record<string, string[]>>({});
const saving = ref(false);

async function loadOlts(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/olts', { params: { page: targetPage } });
    olts.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingId.value = null;
  form.name = '';
  form.outs = 16;
  errors.value = {};
  showModal.value = true;
}

function openEdit(olt: any) {
  editingId.value = olt.id;
  form.name = olt.name;
  form.outs = olt.outs;
  errors.value = {};
  showModal.value = true;
}

async function save() {
  saving.value = true;
  errors.value = {};
  try {
    if (editingId.value) {
      await api.put(`/olts/${editingId.value}`, form);
      showToast('OLT actualizado correctamente');
    } else {
      await api.post('/olts', form);
      showToast('OLT registrado correctamente');
    }
    showModal.value = false;
    await loadOlts(page.value);
  } catch (err: any) {
    if (err.response?.status === 400) {
      showAlert('Error al actualizar OLT !', err.response.data.message, 'info');
    } else {
      errors.value = extractValidationErrors(err);
    }
  } finally {
    saving.value = false;
  }
}

async function deleteOlt(olt: any) {
  if (
    !(await confirmDialog(
      `Eliminar registro de OLT con descripción ${olt.name} ?`,
      'El registro dejará de estar disponible en la base de datos, incluyendo todos sus registros vinculados.'
    ))
  ) {
    return;
  }
  await api.delete(`/olts/${olt.id}`);
  showToast('OLT eliminado correctamente');
  await loadOlts(page.value);
}

onMounted(() => loadOlts(1));
</script>

<template>
  <AppLayout>
    <div>
      <Button v-if="auth.can('admin.olts.create')" type="button" @click="openCreate">
        REGISTRAR NUEVA OLT
      </Button>
    </div>

    <div v-if="loading && olts.length === 0" class="w-full py-8 text-center text-xs text-gray-500">
      Cargando OLTs...
    </div>

    <div v-if="olts.length > 0" class="w-full flex flex-col gap-3 mt-3">
      <RouterLink
        v-for="item in olts"
        :key="item.id"
        :to="auth.can('admin.olts.show') ? `/admin/olts/${item.id}/show` : '#'"
        class="w-full p-3 rounded-2xl bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700/80 shadow-sm hover:shadow-md hover:border-neutral-500 dark:hover:border-neutral-500 transition-all duration-200 flex justify-between items-center gap-3 group"
      >
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-neutral-50 dark:bg-neutral-700/50 border border-neutral-100 dark:border-neutral-700/60 flex items-center justify-center text-neutral-600 dark:text-neutral-400 group-hover:scale-105 transition-transform shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="size-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
            </svg>
          </div>
          <div>
            <h1 class="text-xs font-bold text-gray-800 dark:text-gray-100 group-hover:text-neutral-600 dark:group-hover:text-neutral-400 transition-colors">
              {{ item.name }}
            </h1>
            <span class="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 dark:bg-neutral-700/60 text-gray-600 dark:text-gray-300 text-[10px] font-semibold rounded-md border border-gray-200/60 dark:border-neutral-600/60">
              {{ item.outs }} SALIDAS
            </span>
          </div>
        </div>
        <div class="flex gap-1 items-center">
          <button
            v-if="auth.can('admin.olts.edit')"
            type="button"
            @click.prevent.stop="openEdit(item)"
            title="Editar OLT"
            class="p-1.5 rounded-lg text-orange-500 hover:bg-orange-500 hover:text-white dark:hover:bg-orange-600 duration-150 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-4 block mx-auto">
              <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
            </svg>
          </button>
          <button
            v-if="auth.can('admin.olts.delete')"
            type="button"
            @click.prevent.stop="deleteOlt(item)"
            title="Eliminar OLT"
            class="p-1.5 rounded-lg text-red-500 hover:bg-red-500 hover:text-white dark:hover:bg-red-600 duration-150 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-4 block mx-auto">
              <path d="M10 12V17" />
              <path d="M14 12V17" />
              <path d="M4 7H20" />
              <path d="M6 10V18C6 19.6569 7.34315 21 9 21H15C16.6569 21 18 19.6569 18 18V10" />
              <path d="M9 5C9 3.89543 9.89543 3 11 3H13C14.1046 3 15 3.89543 15 5V7H9V5Z" />
            </svg>
          </button>
        </div>
      </RouterLink>
    </div>

    <div v-if="lastPage > 1" class="sticky bottom-2 z-10 w-full mt-4">
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="loadOlts" />
    </div>

    <DialogModal :show="showModal" max-width="xl" @close="showModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">{{ editingId ? 'ACTUALIZAR OLT' : 'REGISTRAR NUEVA OLT' }}</h1>
        <button
          @click="showModal = false"
          class="rounded-md text-gray-700 p-2 dark:text-gray-400 hover:bg-gray-50 focus:bg-gray-50 dark:hover:bg-neutral-700/40 dark:focus:bg-neutral-700/40 hover:text-gray-600 focus:text-gray-600 dark:hover:text-gray-300 dark:focus:text-gray-300 transition-colors ease-in-out duration-150"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke="currentColor" class="w-4 h-4">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </template>
      <template #content>
        <form @submit.prevent="save" class="w-full grid grid-cols-1 gap-2">
          <div class="w-full">
            <label>Descripción</label>
            <input v-model="form.name" type="text" class="w-full block" />
            <InputError :messages="errors.name" />
          </div>
          <div class="w-full grid lg:grid-cols-2 gap-2">
            <div class="w-full">
              <label>N° salidas</label>
              <input v-model="form.outs" type="number" min="1" step="1" class="w-full block" />
              <InputError :messages="errors.outs" />
            </div>
          </div>
          <div class="text-end mt-2">
            <Button type="submit" :disabled="saving">
              {{ editingId ? 'ACTUALIZAR' : 'REGISTRAR' }}
            </Button>
          </div>
        </form>
      </template>
    </DialogModal>
  </AppLayout>
</template>
