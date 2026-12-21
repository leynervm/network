<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { api, extractValidationErrors } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import Button from '@/components/ui/Button.vue';
import DangerButton from '@/components/ui/DangerButton.vue';
import DialogModal from '@/components/ui/DialogModal.vue';
import InputError from '@/components/ui/InputError.vue';
import Pagination from '@/components/ui/Pagination.vue';
import { showToast, confirmDialog } from '@/utils/alerts';

const auth = useAuthStore();
const products = ref<any[]>([]);
const marcas = ref<any[]>([]);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const search = ref('');
const searchmarca = ref('');
const loading = ref(false);

const showModal = ref(false);
const editingId = ref<number | null>(null);
const form = reactive({
  name: '',
  modelo: '',
  mac: '',
  ip: '',
  pricebuy: '',
  pricesale: '',
  stock: '0',
  marca_id: '',
});
const imageFile = ref<File | null>(null);
const errors = ref<Record<string, string[]>>({});
const saving = ref(false);

async function loadMarcas() {
  const { data } = await api.get('/marcas/all');
  marcas.value = data.data || [];
}

async function load(targetPage = 1) {
  loading.value = true;
  page.value = targetPage;
  try {
    const { data } = await api.get('/products', {
      params: { page: targetPage, search: search.value, searchmarca: searchmarca.value },
    });
    products.value = data.data;
    lastPage.value = data.last_page;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch([search, searchmarca], () => load(1));

function openCreate() {
  editingId.value = null;
  Object.assign(form, { name: '', modelo: '', mac: '', ip: '', pricebuy: '', pricesale: '', stock: '0', marca_id: '' });
  imageFile.value = null;
  errors.value = {};
  showModal.value = true;
}

function openEdit(p: any) {
  editingId.value = p.id;
  Object.assign(form, {
    name: p.name,
    modelo: p.modelo || '',
    mac: p.mac || '',
    ip: p.ip || '',
    pricebuy: p.pricebuy || '',
    pricesale: p.pricesale || '',
    stock: p.stock || '0',
    marca_id: p.marca_id ? String(p.marca_id) : '',
  });
  imageFile.value = null;
  errors.value = {};
  showModal.value = true;
}

function onFileChange(e: Event) {
  const target = e.target as HTMLInputElement;
  imageFile.value = target.files?.[0] || null;
}

async function save() {
  saving.value = true;
  errors.value = {};
  try {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v ?? '')));
    if (imageFile.value) fd.append('image', imageFile.value);

    const config = { headers: { 'Content-Type': 'multipart/form-data' } };
    if (editingId.value) {
      await api.put(`/products/${editingId.value}`, fd, config);
      showToast('Producto actualizado correctamente');
    } else {
      await api.post('/products', fd, config);
      showToast('Producto registrado correctamente');
    }
    showModal.value = false;
    await load(page.value);
  } catch (err) {
    errors.value = extractValidationErrors(err);
  } finally {
    saving.value = false;
  }
}

async function remove(p: any) {
  if (!(await confirmDialog('¿Eliminar producto?', p.name))) return;
  await api.delete(`/products/${p.id}`);
  showToast('Producto eliminado correctamente');
  await load(page.value);
}

onMounted(async () => {
  await Promise.all([loadMarcas(), load(1)]);
});
</script>

<template>
  <AppLayout>
    <div v-if="auth.can('admin.products.create')" class="mb-3">
      <Button type="button" @click="openCreate">REGISTRAR PRODUCTO</Button>
    </div>

    <div class="w-full flex flex-wrap gap-2 mb-2">
      <div class="w-full max-w-sm">
        <label>Buscar producto</label>
        <input v-model="search" type="text" class="w-full block" />
      </div>

      <div v-if="marcas.length > 0" class="w-full max-w-xs">
        <label>Filtrar marca</label>
        <select v-model="searchmarca" class="w-full">
          <option value="">SELECCIONAR...</option>
          <option v-for="m in marcas" :key="m.id" :value="String(m.id)">{{ m.name }}</option>
        </select>
      </div>
    </div>

    <div class="w-full block overflow-x-auto">
      <table class="w-full table text-[10px] border-collapse table-default">
        <thead class="bg-neutral-600 text-white">
          <tr>
            <th>DESCRIPCIÓN PRODUCTO</th>
            <th>MARCA</th>
            <th>DIRECCION IP</th>
            <th>DIRECCION MAC</th>
            <th>PRECIO COMPRA</th>
            <th>STOCK</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="7" class="text-center py-6">Cargando...</td></tr>
          <tr v-for="item in products" :key="item.id">
            <td class="flex gap-1">
              <img
                v-if="item.image"
                :src="`/storage/images/products/${item.image}`"
                alt=""
                class="w-24 h-24 flex-shrink-0 object-cover rounded overflow-hidden"
              />
              <p class="flex-1 w-full">{{ item.name }}</p>
            </td>
            <td class="text-center uppercase w-[100px]">
              {{ item.marca?.name || '' }}
            </td>
            <td class="text-center">{{ item.ip }}</td>
            <td class="text-center">{{ item.mac }}</td>
            <td class="text-center">S/. {{ Number(item.pricebuy || 0).toFixed(2) }}</td>
            <td class="text-center">
              <p class="block w-full">{{ Number(item.stock).toFixed(0) }} UND</p>
              <span
                v-if="Number(item.stock) < 1"
                class="bg-red-500 inline-block mb-1 text-white text-[10px] p-1 rounded leading-3"
              >
                AGOTADO
              </span>
              <span
                v-else
                class="bg-green-500 inline-block mb-1 text-white text-[10px] p-1 rounded leading-3"
              >
                DISPONIBLE
              </span>
            </td>
            <td class="text-center">
              <div class="flex items-center justify-center gap-1">
                <button
                  v-if="auth.can('admin.products.edit')"
                  type="button"
                  @click="openEdit(item)"
                  class="inline-block p-1 rounded-md text-orange-500 hover:bg-orange-500 hover:text-white duration-150"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-6 h-6 block mx-auto">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                  </svg>
                </button>
                <DangerButton v-if="auth.can('admin.products.delete')" @click="remove(item)">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    <line x1="10" x2="10" y1="11" y2="17" />
                    <line x1="14" x2="14" y1="11" y2="17" />
                  </svg>
                </DangerButton>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="lastPage > 1" class="sticky bottom-2 z-10 w-full mt-4">
      <Pagination :current-page="page" :last-page="lastPage" :total="total" @page="load" />
    </div>

    <DialogModal :show="showModal" max-width="2xl" @close="showModal = false">
      <template #title>
        <h1 class="font-semibold text-[10px]">{{ editingId ? 'ACTUALIZAR PRODUCTO' : 'REGISTRAR PRODUCTO' }}</h1>
        <button @click="showModal = false" class="rounded-md text-gray-700 p-2 dark:text-gray-400">X</button>
      </template>
      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label>Nombre</label>
            <input v-model="form.name" type="text" class="w-full block" />
            <InputError :messages="errors.name" />
          </div>
          <div>
            <label>Modelo</label>
            <input v-model="form.modelo" type="text" class="w-full block" />
            <InputError :messages="errors.modelo" />
          </div>
          <div>
            <label>Marca</label>
            <select v-model="form.marca_id" class="w-full">
              <option value="">Seleccionar...</option>
              <option v-for="m in marcas" :key="m.id" :value="String(m.id)">{{ m.name }}</option>
            </select>
            <InputError :messages="errors.marca_id" />
          </div>
          <div>
            <label>Stock</label>
            <input v-model="form.stock" type="number" step="0.01" class="w-full block" />
            <InputError :messages="errors.stock" />
          </div>
          <div>
            <label>MAC</label>
            <input v-model="form.mac" type="text" class="w-full block" />
            <InputError :messages="errors.mac" />
          </div>
          <div>
            <label>IP</label>
            <input v-model="form.ip" type="text" class="w-full block" />
            <InputError :messages="errors.ip" />
          </div>
          <div>
            <label>Precio Compra</label>
            <input v-model="form.pricebuy" type="number" step="0.01" class="w-full block" />
          </div>
          <div>
            <label>Imagen</label>
            <input type="file" accept="image/*" @change="onFileChange" class="w-full text-xs" />
            <InputError :messages="errors.image" />
          </div>
        </div>
        <div class="text-end mt-3">
          <Button type="button" :disabled="saving" @click="save">
            {{ editingId ? 'ACTUALIZAR' : 'REGISTRAR' }}
          </Button>
        </div>
      </template>
    </DialogModal>
  </AppLayout>
</template>
