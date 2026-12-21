<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import Pagination from '@/components/ui/Pagination.vue';
import { showToast, confirmDialog } from '@/utils/alerts';

const auth = useAuthStore();
const antenas = ref<any[]>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const loading = ref(false);

const showModal = ref(false);
const editingId = ref<number | null>(null);
const form = reactive({ name: '', direccion: '' });
const errors = ref<Record<string, string[]>>({});
const saving = ref(false);

async function load(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/antenas', { params: { page: targetPage } });
    antenas.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingId.value = null;
  form.name = '';
  form.direccion = '';
  errors.value = {};
  showModal.value = true;
}

function openEdit(item: any) {
  editingId.value = item.id;
  form.name = item.name;
  form.direccion = item.direccion || '';
  errors.value = {};
  showModal.value = true;
}

async function save() {
  saving.value = true;
  errors.value = {};
  try {
    if (editingId.value) {
      await api.put(`/antenas/${editingId.value}`, form);
      showToast('Antena actualizada correctamente');
    } else {
      await api.post('/antenas', form);
      showToast('Antena registrada correctamente');
    }
    showModal.value = false;
    await load(page.value);
  } catch (err) {
    errors.value = extractValidationErrors(err);
  } finally {
    saving.value = false;
  }
}

async function remove(item: any) {
  if (!(await confirmDialog('Desea eliminar antena seleccionada ?', 'El registro dejará de estar disponible en la base de datos.'))) {
    return;
  }
  await api.delete(`/antenas/${item.id}`);
  showToast('Antena eliminada correctamente');
  await load(page.value);
}

onMounted(() => load(1));
</script>

<template>
  <AppLayout>
    <div>
      <Button v-if="auth.can('admin.antenas.create')" type="button" @click="openCreate">
        REGISTRAR NUEVA ANTENA
      </Button>
    </div>

    <div v-if="loading && antenas.length === 0" class="py-8 text-center text-xs text-gray-500">
      Cargando antenas...
    </div>

    <div v-if="antenas.length > 0" class="w-full grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 mt-5">
      <div
        v-for="item in antenas"
        :key="item.id"
        class="w-full bg-white dark:bg-neutral-700/80 hover:bg-gray-50/80 dark:hover:bg-neutral-700 border border-gray-200 dark:border-neutral-600/80 rounded-2xl shadow-md hover:shadow-lg p-3 flex flex-col justify-between gap-2 transition-all duration-200"
      >
        <span class="w-12 h-12 mx-auto">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="block w-full h-full">
            <path d="M20.3068 15.3312C16.7859 18.8521 11.1336 18.908 7.61276 15.3872C4.09192 11.8663 4.14799 6.21408 7.66883 2.69323M20.3068 15.3312C21.9837 13.6543 20.5139 9.46584 17.0241 5.97596C13.5342 2.48608 9.34571 1.01635 7.66883 2.69323M20.3068 15.3312C18.6299 17.0081 14.4414 15.5384 10.9516 12.0485M7.66883 2.69323C5.99196 4.37011 7.46169 8.55859 10.9516 12.0485M10.9516 12.0485L14 9" />
            <path d="M6.48804 15L4.75106 17.4884C3.3523 19.4923 2.65291 20.4942 3.17039 21.2471C3.68787 22 5.07589 22 7.85193 22H12.1481C14.9241 22 16.3121 22 16.8296 21.2471C17.301 20.5612 16.7625 19.6686 15.6053 18" />
          </svg>
        </span>
        <h1 class="text-[10px] font-semibold text-center">{{ item.name }}</h1>
        <p class="text-[10px] leading-3 text-center">{{ item.direccion }}</p>

        <div class="w-full flex justify-end items-center gap-1">
          <button
            v-if="auth.can('admin.antenas.edit')"
            type="button"
            @click="openEdit(item)"
            title="Editar"
            class="inline-block p-1 rounded-md text-orange-500 hover:bg-orange-500 hover:text-white duration-150 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-4 block mx-auto">
              <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
            </svg>
          </button>

          <button
            v-if="auth.can('admin.antenas.delete')"
            type="button"
            @click="remove(item)"
            title="Eliminar"
            class="inline-block p-1 rounded-md text-red-600 hover:bg-red-600 hover:text-white duration-150 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4 block mx-auto">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              <line x1="10" x2="10" y1="11" y2="17" />
              <line x1="14" x2="14" y1="11" y2="17" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="lastPage > 1" class="sticky bottom-2 z-10 w-full mt-4">
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="load" />
    </div>

    <DialogModal :show="showModal" max-width="xl" @close="showModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">{{ editingId ? 'ACTUALIZAR ANTENA' : 'REGISTRAR ANTENA' }}</h1>
        <button @click="showModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <form @submit.prevent="save" class="w-full grid grid-cols-1 gap-2">
          <div class="w-full">
            <label>Descripción</label>
            <input v-model="form.name" type="text" class="w-full block" />
            <InputError :messages="errors.name" />
          </div>
          <div class="w-full">
            <label>Dirección</label>
            <input v-model="form.direccion" type="text" class="w-full block" />
            <InputError :messages="errors.direccion" />
          </div>
          <div class="text-end mt-2">
            <Button type="submit" :disabled="saving">{{ editingId ? 'ACTUALIZAR' : 'REGISTRAR' }}</Button>
          </div>
        </form>
      </template>
    </DialogModal>
  </AppLayout>
</template>
