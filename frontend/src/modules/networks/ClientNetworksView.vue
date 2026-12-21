<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import L from "leaflet";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { api, extractValidationErrors } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import AppLayout from "@/layouts/AppLayout.vue";
import Button from "@/components/ui/Button.vue";
import DangerButton from "@/components/ui/DangerButton.vue";
import DialogModal from "@/components/ui/DialogModal.vue";
import InputError from "@/components/ui/InputError.vue";
import Pagination from "@/components/ui/Pagination.vue";
import { showToast, showAlert, confirmDialog } from "@/utils/alerts";

dayjs.locale("es");
const auth = useAuthStore();

const SERVICE_TYPES = [
    "CABLE TELEVISIÓN",
    "FIBRA OPTICA",
    "FIBRA OPTICA + CABLE TELEVISIÓN",
    "INTERNET SATELITAL",
];

function isFibra(type: string) {
    return [
        "CABLE TELEVISIÓN",
        "FIBRA OPTICA",
        "FIBRA OPTICA + CABLE TELEVISIÓN",
    ].includes(type);
}

function formatDate(d: string) {
    return dayjs(d).locale("es").format("DD MMM YYYY").toUpperCase();
}

function formatPhone(tel?: string | null) {
    if (!tel) return "";
    return tel.match(/.{1,3}/g)?.join(" ") || tel;
}

const networks = ref<any[]>([]);
const loading = ref(false);
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);

const filters = reactive({
    search: "",
    searchtype: "",
    searchstatus: "",
    searchlocation: "",
    searchdireccion: "",
    searchuser: auth.user?.id ? String(auth.user.id) : "",
});

const meta = reactive<{
    locations: Array<{ id: number; distrito: string }>;
    direcciones: string[];
    ubigeos: any[];
    olts: any[];
    antenas: any[];
    users: Array<{ id: number; name: string }>;
    pppoeProfiles: Array<{ id: string; name: string; rateLimit?: string }>;
}>({
    locations: [],
    direcciones: [],
    ubigeos: [],
    olts: [],
    antenas: [],
    users: [],
    pppoeProfiles: [],
});

async function loadMeta() {
    const [netMeta, mkProfiles] = await Promise.all([
        api.get("/networks/meta", { params: { ...filters } }),
        api
            .get("/mikrotik/profiles", { headers: { "X-Silent-Loading": "1" } })
            .catch(() => ({ data: { data: [] } })),
    ]);
    meta.locations = netMeta.data.locations || [];
    meta.direcciones = netMeta.data.direcciones || [];
    meta.ubigeos = netMeta.data.ubigeos || [];
    meta.olts = netMeta.data.olts || [];
    meta.antenas = netMeta.data.antenas || [];
    meta.users = netMeta.data.users || [];
    meta.pppoeProfiles = mkProfiles.data.data || [];
}

async function loadNetworks(targetPage = 1) {
    loading.value = true;
    page.value = targetPage;
    try {
        const { data } = await api.get("/networks", {
            params: { ...filters, page: targetPage },
        });
        networks.value = data.data;
        lastPage.value = data.last_page;
        total.value = data.total;
        if (Array.isArray(data.direcciones)) {
            meta.direcciones = data.direcciones;
            if (
                filters.searchdireccion &&
                !meta.direcciones.includes(filters.searchdireccion)
            ) {
                filters.searchdireccion = "";
            }
        }
    } finally {
        loading.value = false;
    }
}

watch(filters, () => loadNetworks(1), { deep: true });

// Create Modal
const showCreateModal = ref(false);
const createErrors = ref<Record<string, string[]>>({});
const savingCreate = ref(false);
const createForm = reactive({
    date: new Date().toISOString().slice(0, 10),
    document: "",
    name: "",
    client_id: null as number | null,
    codigo_slp: "",
    telefono: "",
    ubigeo_id: "",
    location: "",
    type: "CABLE TELEVISIÓN",
    price: "",
    direccion: "",
    descripcion: "",
    latitude: "-12.0464",
    longitude: "-77.0428",
    zoom: "14",
    antena_id: "",
    olt_id: "",
    spliter_id: "",
    boxnav_id: "",
    portboxnav_id: "",
    portnumber: "",
    addequipament: false,
    equipos: [] as Array<{
        id_equipo: string;
        descripcionequipo: string;
        tipoentrega: string;
        mac: string;
        priceequipo: number;
    }>,
    pppoe_user: "",
    pppoe_password: "",
    pppoe_profile: "default",
    pppoe_remote_address: "",
});

const tempEquipo = reactive({
    descripcionequipo: "",
    tipoentrega: "ALQUILADO",
    mac: "",
    priceequipo: 0,
});

const createSpliters = computed(() => {
    const olt = meta.olts.find(
        (o) => String(o.id) === String(createForm.olt_id),
    );
    return olt?.spliters || [];
});
const createBoxnavs = computed(() => {
    const sp = createSpliters.value.find(
        (s: any) => String(s.id) === String(createForm.spliter_id),
    );
    return sp?.boxnavs || [];
});
const createPorts = computed(() => {
    const bx = createBoxnavs.value.find(
        (b: any) => String(b.id) === String(createForm.boxnav_id),
    );
    return bx?.portboxnavs || [];
});

watch(
    () => createForm.ubigeo_id,
    (val) => {
        const u = meta.ubigeos.find((x) => String(x.id) === String(val));
        if (u) createForm.location = u.distrito;
    },
);

async function lookupClient() {
    createErrors.value = {};
    try {
        const { data } = await api.get(
            `/networks/lookup-client/${createForm.document}`,
        );
        createForm.name = data.name;
        createForm.client_id = data.client_id;
        showToast("Cliente encontrado");
    } catch (err) {
        createErrors.value = extractValidationErrors(err);
    }
}

function addEquipoToCreate() {
    if (
        !tempEquipo.descripcionequipo ||
        tempEquipo.descripcionequipo.length < 3
    )
        return;
    createForm.equipos.push({
        id_equipo: String(Date.now() + Math.random()),
        descripcionequipo: tempEquipo.descripcionequipo,
        tipoentrega: tempEquipo.tipoentrega,
        mac: tempEquipo.mac,
        priceequipo: Number(tempEquipo.priceequipo || 0),
    });
    tempEquipo.descripcionequipo = "";
    tempEquipo.mac = "";
    tempEquipo.priceequipo = 0;
}

function removeEquipoFromCreate(id: string) {
    createForm.equipos = createForm.equipos.filter((e) => e.id_equipo !== id);
}

let createMap: L.Map | null = null;
let createMarker: L.Marker | null = null;

const locating = ref(false);

function findNearestUbigeo(lat: number, lng: number) {
    let best: any = null;
    let minDist = Infinity;
    for (const u of meta.ubigeos) {
        const uLat = Number(u.latitud);
        const uLng = Number(u.longitud);
        if (
            !Number.isFinite(uLat) ||
            !Number.isFinite(uLng) ||
            (uLat === 0 && uLng === 0)
        )
            continue;
        const dist = Math.hypot(lat - uLat, lng - uLng);
        if (dist < minDist) {
            minDist = dist;
            best = u;
        }
    }
    return best;
}

function locateMe(mode: "create" | "edit") {
    if (!navigator.geolocation) {
        showAlert(
            "No soportado",
            "Tu navegador no soporta geolocalización.",
            "info",
        );
        return;
    }
    locating.value = true;
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            locating.value = false;
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            const form = mode === "create" ? createForm : editForm;
            const map = mode === "create" ? createMap : editMap;
            const marker = mode === "create" ? createMarker : editMarker;

            form.latitude = lat.toFixed(6);
            form.longitude = lng.toFixed(6);
            form.zoom = "16";

            if (map && marker) {
                map.setView([lat, lng], 16);
                marker.setLatLng([lat, lng]);
            }

            const nearest = findNearestUbigeo(lat, lng);
            if (nearest) {
                form.ubigeo_id = String(nearest.id);
                form.location = nearest.distrito;
            }
            showToast("Ubicación actual obtenida");
        },
        (err) => {
            locating.value = false;
            showAlert(
                "Error de ubicación",
                err.message || "No se pudo obtener tu ubicación actual.",
                "error",
            );
        },
        { enableHighAccuracy: true, timeout: 10000 },
    );
}

function initCreateMap() {
    setTimeout(() => {
        const el = document.getElementById("create-network-map");
        if (!el) return;
        if (createMap) {
            createMap.remove();
            createMap = null;
        }
        const lat = Number(createForm.latitude) || -12.0464;
        const lng = Number(createForm.longitude) || -77.0428;
        createMap = L.map(el).setView(
            [lat, lng],
            Number(createForm.zoom) || 14,
        );
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap",
        }).addTo(createMap);
        createMarker = L.marker([lat, lng], { draggable: true }).addTo(
            createMap,
        );
        createMarker.on("dragend", () => {
            const pos = createMarker!.getLatLng();
            createForm.latitude = pos.lat.toFixed(6);
            createForm.longitude = pos.lng.toFixed(6);
        });
        createMap.on("click", (e: L.LeafletMouseEvent) => {
            createMarker?.setLatLng(e.latlng);
            createForm.latitude = e.latlng.lat.toFixed(6);
            createForm.longitude = e.latlng.lng.toFixed(6);
        });
    }, 200);
}

function openCreateModal() {
    createErrors.value = {};
    showCreateModal.value = true;
    initCreateMap();
}

async function submitCreate() {
    savingCreate.value = true;
    createErrors.value = {};
    try {
        await api.post("/networks", createForm);
        showCreateModal.value = false;
        showToast("Servicio internet registrado correctamente");
        await Promise.all([loadNetworks(1), loadMeta()]);
    } catch (err: any) {
        if (err.response?.status === 400) {
            showAlert("Atención", err.response.data.message, "info");
        } else {
            createErrors.value = extractValidationErrors(err);
        }
    } finally {
        savingCreate.value = false;
    }
}

// Edit Modal
const showEditModal = ref(false);
const editErrors = ref<Record<string, string[]>>({});
const savingEdit = ref(false);
const editId = ref<number | null>(null);
const editClientDocument = ref("");
const editForm = reactive({
    client_document: "",
    client_name: "",
    codigo_slp: "",
    telefono: "",
    location: "",
    type: "",
    price: "",
    direccion: "",
    latitude: "",
    longitude: "",
    zoom: "14",
    ubigeo_id: "",
    antena_id: "",
    olt_id: "",
    spliter_id: "",
    boxnav_id: "",
    portboxnav_id: "",
    pppoe_user: "",
    pppoe_password: "",
    pppoe_profile: "default",
    pppoe_remote_address: "",
});

const editSpliters = computed(() => {
    const olt = meta.olts.find((o) => String(o.id) === String(editForm.olt_id));
    return olt?.spliters || [];
});
const editBoxnavs = computed(() => {
    const sp = editSpliters.value.find(
        (s: any) => String(s.id) === String(editForm.spliter_id),
    );
    return sp?.boxnavs || [];
});
const editPorts = computed(() => {
    const bx = editBoxnavs.value.find(
        (b: any) => String(b.id) === String(editForm.boxnav_id),
    );
    return bx?.portboxnavs || [];
});

let editMap: L.Map | null = null;
let editMarker: L.Marker | null = null;

function initEditMap() {
    setTimeout(() => {
        const el = document.getElementById("edit-network-map");
        if (!el) return;
        if (editMap) {
            editMap.remove();
            editMap = null;
        }
        const lat = Number(editForm.latitude) || -12.0464;
        const lng = Number(editForm.longitude) || -77.0428;
        const zm = Number(editForm.zoom) || 14;
        editMap = L.map(el).setView([lat, lng], zm);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap",
        }).addTo(editMap);
        editMarker = L.marker([lat, lng], { draggable: true }).addTo(editMap);
        editMarker.on("dragend", () => {
            const pos = editMarker!.getLatLng();
            editForm.latitude = pos.lat.toFixed(6);
            editForm.longitude = pos.lng.toFixed(6);
        });
        editMap.on("click", (e: L.LeafletMouseEvent) => {
            editMarker?.setLatLng(e.latlng);
            editForm.latitude = e.latlng.lat.toFixed(6);
            editForm.longitude = e.latlng.lng.toFixed(6);
        });
        editMap.on("zoomend", () => {
            if (editMap) editForm.zoom = String(editMap.getZoom());
        });
    }, 200);
}

watch(
    () => editForm.ubigeo_id,
    (val) => {
        const u = meta.ubigeos.find((x) => String(x.id) === String(val));
        if (u) editForm.location = u.distrito;
    },
);

function openEditModal(net: any) {
    editErrors.value = {};
    editId.value = net.id;
    editClientDocument.value = net.client?.document || "";
    editForm.client_document = net.client?.document || "";
    editForm.client_name = net.client?.name || "";
    editForm.codigo_slp = net.codigo_slp || "";
    editForm.telefono = net.telefono || "";
    editForm.location = net.location || "";
    editForm.type = net.type;
    editForm.price = net.price;
    editForm.direccion = net.direccion;
    editForm.latitude = net.latitude || "-12.0464";
    editForm.longitude = net.longitude || "-77.0428";
    editForm.zoom = net.zoom || "14";
    editForm.ubigeo_id = net.ubigeo_id ? String(net.ubigeo_id) : "";
    editForm.pppoe_user = net.pppoe_user || "";
    editForm.pppoe_password = net.pppoe_password || "";
    editForm.pppoe_profile = net.pppoe_profile || "default";
    editForm.pppoe_remote_address = net.pppoe_remote_address || "";
    if (isFibra(net.type) && net.networkable) {
        editForm.olt_id = String(net.networkable.boxnav?.spliter?.olt_id || "");
        editForm.spliter_id = String(net.networkable.boxnav?.spliter_id || "");
        editForm.boxnav_id = String(net.networkable.boxnav_id || "");
        editForm.portboxnav_id = String(net.networkable_id || "");
        editForm.antena_id = "";
    } else {
        editForm.antena_id = net.networkable_id
            ? String(net.networkable_id)
            : "";
        editForm.olt_id = "";
        editForm.spliter_id = "";
        editForm.boxnav_id = "";
        editForm.portboxnav_id = "";
    }
    showEditModal.value = true;
    initEditMap();
}

async function lookupEditClient() {
    editErrors.value = {};
    try {
        const { data } = await api.get(
            `/networks/lookup-client/${editForm.client_document}`,
        );
        editForm.client_name = data.name;
        showToast("Cliente encontrado");
    } catch (err) {
        editErrors.value = extractValidationErrors(err);
    }
}

async function submitEdit() {
    if (!editId.value) return;
    savingEdit.value = true;
    editErrors.value = {};
    try {
        await api.put(`/networks/${editId.value}`, editForm);
        showEditModal.value = false;
        showToast("Servicio internet actualizado correctamente");
        await Promise.all([loadNetworks(page.value), loadMeta()]);
    } catch (err) {
        editErrors.value = extractValidationErrors(err);
    } finally {
        savingEdit.value = false;
    }
}

async function suspender(net: any) {
    if (
        !(await confirmDialog(
            "¿Suspender servicio?",
            `Se suspenderá el servicio de ${net.client?.name}`,
        ))
    )
        return;
    await api.put(`/networks/${net.id}/suspender`);
    showToast("Servicio internet suspendido correctamente");
    await loadNetworks(page.value);
}

async function reconectar(net: any) {
    if (
        !(await confirmDialog(
            "¿Reconectar servicio?",
            `Se activará el servicio de ${net.client?.name}`,
        ))
    )
        return;
    await api.put(`/networks/${net.id}/reconectar`);
    showToast("Servicio internet reconectado correctamente");
    await loadNetworks(page.value);
}

async function deleteNetwork(net: any) {
    if (
        !(await confirmDialog(
            "¿Eliminar servicio?",
            `Se eliminará ${net.code || net.client?.name}`,
        ))
    )
        return;
    await api.delete(`/networks/${net.id}`);
    showToast("Eliminado correctamente");
    await loadNetworks(page.value);
}

function downloadExport(kind: "export-excel" | "export-pdf") {
    const qs = new URLSearchParams(
        Object.entries(filters).filter(([, v]) => v !== "") as [
            string,
            string,
        ][],
    ).toString();
    window.open(`/api/networks/${kind}?${qs}`, "_blank");
}

async function testMikrotik() {
    try {
        const { data } = await api.get("/mikrotik/status");
        if (!data.enabled) {
            showAlert("MikroTik Deshabilitado", data.message, "info");
            return;
        }
        showAlert(
            "Conexión MikroTik Exitosa",
            `Router: ${data.identity} | RouterOS: v${data.version} | Modelo: ${data.boardName} | Uptime: ${data.uptime} | CPU: ${data.cpuLoad}%`,
            "success",
        );
    } catch (err: any) {
        showAlert(
            "Error de Conexión MikroTik",
            err?.response?.data?.message ||
                "No se pudo conectar al router MikroTik.",
            "error",
        );
    }
}

onMounted(async () => {
    await Promise.all([loadMeta(), loadNetworks(1)]);
});
</script>

<template>
    <AppLayout>
        <!-- Create Client Network Button (matching dashboard.blade.php) -->
        <div class="w-full flex flex-wrap items-center gap-2">
            <Button
                v-if="auth.can('admin.networks.create')"
                type="button"
                @click="openCreateModal"
            >
                REGISTRAR NUEVO CLIENTE INTERNET
            </Button>
            <Button
                type="button"
                @click="testMikrotik"
                class="!bg-indigo-600 hover:!bg-indigo-700"
            >
                PROBAR CONEXIÓN MIKROTIK
            </Button>
        </div>

        <!-- Show Client Networks (matching show-client-networks.blade.php) -->
        <div class="w-full mt-5">
            <div class="w-full flex flex-wrap gap-2 mb-2">
                <div class="w-full max-w-xs">
                    <label>Buscar cliente</label>
                    <input
                        v-model="filters.search"
                        type="text"
                        class="w-full block"
                    />
                </div>
                <div class="w-full max-w-48">
                    <label>Tipo servicio</label>
                    <select v-model="filters.searchtype" class="w-full">
                        <option value="">TODOS</option>
                        <option v-for="t in SERVICE_TYPES" :key="t" :value="t">
                            {{ t }}
                        </option>
                    </select>
                </div>
                <div class="w-full max-w-48">
                    <label>Estado</label>
                    <select v-model="filters.searchstatus" class="w-full">
                        <option value="">TODOS</option>
                        <option value="0">ACTIVO</option>
                        <option value="2">SUSPENDIDO</option>
                    </select>
                </div>
                <div class="w-full max-w-48">
                    <label>Seleccionar Lugar</label>
                    <select v-model="filters.searchlocation" class="w-full">
                        <option value="">TODOS</option>
                        <option
                            v-for="loc in meta.locations"
                            :key="loc.id"
                            :value="String(loc.id)"
                        >
                            {{ loc.distrito }}
                        </option>
                    </select>
                </div>
                <div class="w-full max-w-48">
                    <label>Seleccionar Dirección</label>
                    <select v-model="filters.searchdireccion" class="w-full">
                        <option value="">TODOS</option>
                        <option
                            v-for="dir in meta.direcciones"
                            :key="dir"
                            :value="dir"
                        >
                            {{ dir }}
                        </option>
                    </select>
                </div>
                <div class="flex items-end gap-2 ml-auto">
                    <button
                        type="button"
                        @click="downloadExport('export-excel')"
                        class="inline-flex items-center justify-center p-2 bg-emerald-600 dark:bg-emerald-700 border border-transparent rounded-xl font-semibold text-[10px] text-white uppercase tracking-widest hover:bg-emerald-500 dark:hover:bg-emerald-600 transition-colors gap-1 shadow-sm h-[38px] min-h-[38px]"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke-width="2"
                            stroke="currentColor"
                            class="size-4"
                        >
                            <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                            />
                        </svg>
                        EXCEL
                    </button>
                    <DangerButton
                        @click="downloadExport('export-pdf')"
                        class="inline-flex items-center justify-center h-[38px] min-h-[38px] gap-1 shadow-sm"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke-width="2"
                            stroke="currentColor"
                            class="size-4"
                        >
                            <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12 3 3m0 0 3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                            />
                        </svg>
                        PDF
                    </DangerButton>
                </div>
            </div>

            <div class="w-full block overflow-x-auto">
                <table
                    class="w-full table text-[10px] border-collapse table-default"
                >
                    <thead class="bg-neutral-600 text-white">
                        <tr>
                            <th>COD. SERVICIO</th>
                            <th style="min-width: 100px">FECHA ALTA</th>
                            <th style="min-width: 240px" class="text-left">
                                CLIENTE
                            </th>
                            <th style="min-width: 150px">TIPO SERVICIO</th>
                            <th style="min-width: 150px">CONEXIÓN</th>
                            <th style="min-width: 100px">PRECIO</th>
                            <th>ESTADO</th>
                            <th>PROVEEDOR</th>
                            <th
                                v-if="
                                    auth.can('admin.networks.edit') ||
                                    auth.can('admin.networks.delete')
                                "
                            >
                                OPCIONES
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="loading">
                            <td colspan="9" class="text-center py-6">
                                Cargando...
                            </td>
                        </tr>
                        <tr v-for="item in networks" :key="item.id">
                            <td class="text-center">
                                <RouterLink
                                    :to="`/admin/client-network/${item.id}/show`"
                                    class="text-xs inline-flex gap-1 items-center justify-center text-blue-500 hover:text-blue-800 duration-150 transition-colors"
                                    title="Ver detalle"
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke-width="2"
                                        stroke="currentColor"
                                        class="size-4"
                                    >
                                        <path
                                            d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"
                                        />
                                    </svg>
                                    <span
                                        class="flex-1 flex flex-col gap-1 items-center justify-center"
                                    >
                                        <span
                                            v-if="item.codigo_slp"
                                            class="text-[9px] border bg-blue-50 border-blue-300 dark:bg-blue-900/50 dark:border-blue-500 dark:text-blue-100 rounded-lg p-0.5 whitespace-nowrap"
                                        >
                                            {{ item.codigo_slp }}
                                        </span>
                                        {{ item.code }}
                                    </span>
                                </RouterLink>
                            </td>
                            <td class="text-center uppercase w-[100px]">
                                {{ formatDate(item.date) }}
                            </td>
                            <td class="text-left">
                                <p>
                                    <span
                                        class="font-bold text-neutral-600 dark:text-neutral-300"
                                    >
                                        [{{ item.client?.document }}]
                                    </span>
                                    {{ item.client?.name }}
                                </p>
                                <p
                                    class="text-green-600 dark:text-green-500 flex items-center gap-1 font-medium mt-1"
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        class="w-3 h-3"
                                    >
                                        <path
                                            fill-rule="evenodd"
                                            d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 006.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z"
                                            clip-rule="evenodd"
                                        />
                                    </svg>
                                    {{ formatPhone(item.telefono) }}
                                </p>
                                <p
                                    class="text-[10px] text-neutral-600 dark:text-neutral-400"
                                >
                                    {{ item.direccion }}
                                    <template v-if="item.ubigeo">
                                        - {{ item.ubigeo.distrito }} -
                                        {{ item.ubigeo.provincia }}
                                    </template>
                                </p>
                            </td>
                            <td class="text-center">{{ item.type }}</td>
                            <td class="text-center">
                                <template v-if="item.networkable">
                                    <template v-if="!isFibra(item.type)">
                                        <p class="text-[10px] text-neutral-500">
                                            {{ item.networkable.name }}
                                        </p>
                                        <p>{{ item.networkable.direccion }}</p>
                                    </template>
                                    <template v-else>
                                        <p class="text-[10px] text-neutral-500">
                                            {{
                                                item.networkable.boxnav?.spliter
                                                    ?.olt?.name
                                            }}
                                            »
                                            {{
                                                item.networkable.boxnav?.spliter
                                                    ?.name
                                            }}
                                            »
                                            {{ item.networkable.boxnav?.name }}
                                        </p>
                                        <p class="font-medium text-xs">
                                            {{
                                                item.networkable.alias ||
                                                item.networkable.code
                                            }}
                                        </p>
                                    </template>
                                </template>
                                <p
                                    v-if="item.pppoe_user"
                                    class="text-[9px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5"
                                >
                                    PPPoE: {{ item.pppoe_user }} ({{
                                        item.pppoe_profile || "default"
                                    }})
                                </p>
                            </td>
                            <td class="text-center">
                                S/. {{ Number(item.price).toFixed(2) }}
                            </td>
                            <td class="text-center align-middle">
                                <span
                                    v-if="item.status === '2'"
                                    class="bg-rose-500 dark:bg-rose-600 inline-block mb-1 text-white text-[9px] font-bold p-1 px-1.5 rounded tracking-wider"
                                >
                                    SUSPENDIDO
                                </span>
                                <span
                                    v-else
                                    class="bg-emerald-500 dark:bg-emerald-600 inline-block mb-1 text-white text-[9px] font-bold p-1 px-1.5 rounded tracking-wider"
                                >
                                    ACTIVO
                                </span>
                            </td>
                            <td class="text-center align-middle">
                                <span
                                    class="text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                                >
                                    {{ item.user?.name || "-" }}
                                </span>
                            </td>
                            <td
                                v-if="
                                    auth.can('admin.networks.edit') ||
                                    auth.can('admin.networks.delete')
                                "
                                class="text-center"
                            >
                                <div
                                    class="flex items-center justify-center gap-1"
                                >
                                    <template
                                        v-if="auth.can('admin.networks.edit')"
                                    >
                                        <Button
                                            v-if="item.status === '2'"
                                            type="button"
                                            @click="reconectar(item)"
                                            class="!bg-emerald-600 hover:!bg-emerald-700 dark:!bg-emerald-600 dark:hover:!bg-emerald-500 !text-white !py-1.5 !text-[10px] shadow-sm transition-all"
                                        >
                                            RECONECTAR
                                        </Button>
                                        <Button
                                            v-else
                                            type="button"
                                            @click="suspender(item)"
                                            class="!bg-orange-500 hover:!bg-orange-600 dark:!bg-orange-600 dark:hover:!bg-orange-500 !text-white !py-1.5 !text-[10px] shadow-sm transition-all"
                                        >
                                            SUSPENDER
                                        </Button>

                                        <button
                                            type="button"
                                            @click="openEditModal(item)"
                                            title="Editar"
                                            class="inline-block p-1 rounded-md text-orange-500 hover:bg-orange-500 hover:text-white duration-150 transition-colors"
                                        >
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke-width="2"
                                                stroke="currentColor"
                                                class="size-4 block mx-auto"
                                            >
                                                <path
                                                    stroke-linecap="round"
                                                    stroke-linejoin="round"
                                                    d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                                                />
                                            </svg>
                                        </button>
                                    </template>

                                    <button
                                        v-if="auth.can('admin.networks.delete')"
                                        type="button"
                                        @click="deleteNetwork(item)"
                                        title="Eliminar"
                                        class="inline-block p-1 rounded-md text-red-600 hover:bg-red-600 hover:text-white duration-150 transition-colors"
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            stroke-width="2"
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                            class="size-4 block mx-auto"
                                        >
                                            <path d="M3 6h18" />
                                            <path
                                                d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"
                                            />
                                            <path
                                                d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
                                            />
                                            <line
                                                x1="10"
                                                x2="10"
                                                y1="11"
                                                y2="17"
                                            />
                                            <line
                                                x1="14"
                                                x2="14"
                                                y1="11"
                                                y2="17"
                                            />
                                        </svg>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div v-if="lastPage > 1" class="sticky bottom-2 z-10 w-full mt-4">
                <Pagination
                    :current-page="page"
                    :last-page="lastPage"
                    :total="total"
                    @page="loadNetworks"
                />
            </div>
        </div>

        <!-- Create Modal -->
        <DialogModal
            :show="showCreateModal"
            max-width="4xl"
            @close="showCreateModal = false"
        >
            <template #title>
                <h1 class="font-semibold text-[10px]">
                    REGISTRAR CLIENTE INTERNET
                </h1>
                <button
                    @click="showCreateModal = false"
                    class="rounded-md text-gray-700 p-2 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-neutral-700/40"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke-width="3"
                        stroke="currentColor"
                        class="w-4 h-4"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                        />
                    </svg>
                </button>
            </template>
            <template #content>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                        <label>Fecha</label>
                        <input
                            v-model="createForm.date"
                            type="date"
                            class="w-full block"
                        />
                        <InputError :messages="createErrors.date" />
                    </div>
                    <div>
                        <label>DNI / RUC</label>
                        <div class="flex gap-1">
                            <input
                                v-model="createForm.document"
                                type="text"
                                placeholder="8 u 11 dígitos"
                                class="w-full block"
                                @keydown.enter.prevent="lookupClient"
                            />
                            <Button type="button" @click="lookupClient"
                                >BUSCAR</Button
                            >
                        </div>
                        <InputError :messages="createErrors.document" />
                    </div>
                    <div>
                        <label>Nombre / Razón Social</label>
                        <input
                            v-model="createForm.name"
                            type="text"
                            class="w-full block"
                        />
                        <InputError :messages="createErrors.name" />
                    </div>

                    <div>
                        <label>Teléfono</label>
                        <input
                            v-model="createForm.telefono"
                            type="text"
                            placeholder="9 dígitos"
                            class="w-full block"
                        />
                        <InputError :messages="createErrors.telefono" />
                    </div>
                    <div>
                        <label>Código SLP</label>
                        <input
                            v-model="createForm.codigo_slp"
                            type="text"
                            class="w-full block"
                        />
                        <InputError :messages="createErrors.codigo_slp" />
                    </div>
                    <div>
                        <label>Distrito (Ubigeo)</label>
                        <select v-model="createForm.ubigeo_id" class="w-full">
                            <option value="">SELECCIONAR...</option>
                            <option
                                v-for="u in meta.ubigeos"
                                :key="u.id"
                                :value="String(u.id)"
                            >
                                {{ u.departamento }} - {{ u.provincia }} -
                                {{ u.distrito }}
                            </option>
                        </select>
                        <InputError :messages="createErrors.ubigeo_id" />
                    </div>

                    <div>
                        <label>Tipo servicio</label>
                        <select v-model="createForm.type" class="w-full">
                            <option
                                v-for="t in SERVICE_TYPES"
                                :key="t"
                                :value="t"
                            >
                                {{ t }}
                            </option>
                        </select>
                    </div>
                    <div>
                        <label>Precio Mensual (S/)</label>
                        <input
                            v-model="createForm.price"
                            type="number"
                            step="0.01"
                            class="w-full block"
                        />
                        <InputError :messages="createErrors.price" />
                    </div>
                    <div>
                        <label>Dirección</label>
                        <input
                            v-model="createForm.direccion"
                            type="text"
                            class="w-full block"
                        />
                        <InputError :messages="createErrors.direccion" />
                    </div>
                </div>

                <div
                    v-if="isFibra(createForm.type)"
                    class="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 p-2.5 bg-gray-50 dark:bg-neutral-800 rounded-2xl border dark:border-neutral-700"
                >
                    <div>
                        <label>OLT</label>
                        <select v-model="createForm.olt_id" class="w-full">
                            <option value="">SELECCIONAR OLT</option>
                            <option
                                v-for="o in meta.olts"
                                :key="o.id"
                                :value="String(o.id)"
                            >
                                {{ o.name }}
                            </option>
                        </select>
                    </div>
                    <div>
                        <label>Splitter</label>
                        <select v-model="createForm.spliter_id" class="w-full">
                            <option value="">SELECCIONAR SPLITTER</option>
                            <option
                                v-for="s in createSpliters"
                                :key="s.id"
                                :value="String(s.id)"
                            >
                                {{ s.name }}
                            </option>
                        </select>
                    </div>
                    <div>
                        <label>Caja NAP</label>
                        <select v-model="createForm.boxnav_id" class="w-full">
                            <option value="">SELECCIONAR CAJA</option>
                            <option
                                v-for="b in createBoxnavs"
                                :key="b.id"
                                :value="String(b.id)"
                            >
                                {{ b.name }}
                            </option>
                        </select>
                    </div>
                    <div>
                        <label>Puerto NAP</label>
                        <select
                            v-model="createForm.portboxnav_id"
                            class="w-full"
                        >
                            <option value="">SELECCIONAR PUERTO</option>
                            <option
                                v-for="p in createPorts"
                                :key="p.id"
                                :value="String(p.id)"
                            >
                                {{ p.code }} {{ p.alias ? `(${p.alias})` : "" }}
                            </option>
                        </select>
                        <InputError :messages="createErrors.portboxnav_id" />
                    </div>
                </div>
                <div
                    v-else
                    class="mt-3 p-2.5 bg-gray-50 dark:bg-neutral-800 rounded-2xl border dark:border-neutral-700"
                >
                    <label>Antena</label>
                    <select v-model="createForm.antena_id" class="w-full">
                        <option value="">SELECCIONAR ANTENA...</option>
                        <option
                            v-for="a in meta.antenas"
                            :key="a.id"
                            :value="String(a.id)"
                        >
                            {{ a.name }}
                        </option>
                    </select>
                    <InputError :messages="createErrors.antena_id" />
                </div>

                <div class="mt-3">
                    <div class="grid grid-cols-2 gap-2 mb-2">
                        <div>
                            <label>Latitud</label>
                            <input
                                v-model="createForm.latitude"
                                type="text"
                                class="w-full block"
                            />
                        </div>
                        <div>
                            <label>Longitud</label>
                            <input
                                v-model="createForm.longitude"
                                type="text"
                                class="w-full block"
                            />
                        </div>
                    </div>
                    <div
                        class="relative w-full h-64 rounded-2xl overflow-hidden border border-gray-300 dark:border-neutral-700"
                    >
                        <div
                            id="create-network-map"
                            class="w-full h-full z-0"
                        ></div>
                        <button
                            type="button"
                            :disabled="locating"
                            @click="locateMe('create')"
                            title="Obtener mi ubicación actual"
                            class="absolute bottom-3 right-3 z-[400] w-9 h-9 rounded-xl bg-white dark:bg-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-neutral-600 shadow-lg flex items-center justify-center transition disabled:opacity-50"
                        >
                            <svg
                                v-if="!locating"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke-width="2"
                                stroke="currentColor"
                                class="size-5"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M12 2v3m0 14v3m10-10h-3M5 12H2m16.364 0a6.364 6.364 0 1 1-12.728 0 6.364 6.364 0 0 1 12.728 0Zm-4.364 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"
                                />
                            </svg>
                            <svg
                                v-else
                                class="size-4 animate-spin"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    class="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    stroke-width="4"
                                ></circle>
                                <path
                                    class="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8v8H4z"
                                ></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div
                    class="mt-3 p-2.5 bg-gray-50 dark:bg-neutral-800 rounded-2xl border dark:border-neutral-700"
                >
                    <div
                        class="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-2"
                    >
                        Credenciales MikroTik PPPoE (RouterOS v6.49.15)
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div>
                            <label>Usuario PPPoE</label>
                            <input
                                v-model="createForm.pppoe_user"
                                type="text"
                                placeholder="Ej. cliente01"
                                class="w-full block"
                            />
                        </div>
                        <div>
                            <label>Contraseña PPPoE</label>
                            <input
                                v-model="createForm.pppoe_password"
                                type="text"
                                placeholder="••••••"
                                class="w-full block"
                            />
                        </div>
                        <div>
                            <label>Perfil MikroTik</label>
                            <input
                                v-model="createForm.pppoe_profile"
                                list="pppoe-profiles-list"
                                type="text"
                                placeholder="default"
                                class="w-full block"
                            />
                            <datalist id="pppoe-profiles-list">
                                <option
                                    v-for="pr in meta.pppoeProfiles"
                                    :key="pr.name"
                                    :value="pr.name"
                                >
                                    {{ pr.name }}
                                    {{
                                        pr.rateLimit ? `(${pr.rateLimit})` : ""
                                    }}
                                </option>
                            </datalist>
                        </div>
                        <div>
                            <label>IP Remota (Opcional)</label>
                            <input
                                v-model="createForm.pppoe_remote_address"
                                type="text"
                                placeholder="10.10.0.50"
                                class="w-full block"
                            />
                        </div>
                    </div>
                </div>

                <div class="mt-3">
                    <label
                        class="inline-flex items-center gap-2 cursor-pointer"
                    >
                        <input
                            v-model="createForm.addequipament"
                            type="checkbox"
                        />
                        <span>Agregar Equipos</span>
                    </label>
                    <div
                        v-if="createForm.addequipament"
                        class="mt-2 p-2.5 border rounded-lg dark:border-neutral-700 space-y-2"
                    >
                        <div
                            class="grid grid-cols-1 md:grid-cols-5 gap-2 items-end"
                        >
                            <div>
                                <label>Descripción</label>
                                <input
                                    v-model="tempEquipo.descripcionequipo"
                                    type="text"
                                    class="w-full block"
                                />
                            </div>
                            <div>
                                <label>Tipo Entrega</label>
                                <select
                                    v-model="tempEquipo.tipoentrega"
                                    class="w-full"
                                >
                                    <option value="ALQUILADO">ALQUILADO</option>
                                    <option value="VENDIDO">VENDIDO</option>
                                </select>
                            </div>
                            <div>
                                <label>MAC</label>
                                <input
                                    v-model="tempEquipo.mac"
                                    type="text"
                                    class="w-full block"
                                />
                            </div>
                            <div>
                                <label>Precio</label>
                                <input
                                    v-model="tempEquipo.priceequipo"
                                    type="number"
                                    step="0.01"
                                    class="w-full block"
                                />
                            </div>
                            <Button type="button" @click="addEquipoToCreate"
                                >+ AÑADIR</Button
                            >
                        </div>
                        <div
                            v-for="eq in createForm.equipos"
                            :key="eq.id_equipo"
                            class="flex justify-between items-center text-[10px] bg-gray-100 dark:bg-neutral-800 px-2 py-1 rounded"
                        >
                            <span
                                >{{ eq.descripcionequipo }} ({{
                                    eq.tipoentrega
                                }}) — S/ {{ eq.priceequipo }}</span
                            >
                            <button
                                type="button"
                                @click="removeEquipoFromCreate(eq.id_equipo)"
                                class="text-red-500"
                            >
                                Quitar
                            </button>
                        </div>
                    </div>
                </div>

                <div class="text-end mt-3">
                    <Button
                        type="button"
                        :disabled="savingCreate"
                        @click="submitCreate"
                    >
                        {{ savingCreate ? "GUARDANDO..." : "REGISTRAR" }}
                    </Button>
                </div>
            </template>
        </DialogModal>

        <!-- Edit Modal -->
        <DialogModal
            :show="showEditModal"
            max-width="4xl"
            @close="showEditModal = false"
        >
            <template #title>
                <h1 class="font-semibold text-[10px]">
                    ACTUALIZAR CLIENTE INTERNET
                </h1>
                <button
                    @click="showEditModal = false"
                    class="rounded-md text-gray-700 p-2 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-neutral-700/40"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke-width="3"
                        stroke="currentColor"
                        class="w-4 h-4"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                        />
                    </svg>
                </button>
            </template>
            <template #content>
                <form
                    @submit.prevent="submitEdit"
                    class="w-full grid grid-cols-1 gap-2"
                >
                    <div class="w-full grid grid-cols-1 gap-2 md:grid-cols-3">
                        <div class="w-full">
                            <label>Documento (DNI/RUC)</label>
                            <div class="flex gap-1">
                                <input
                                    v-model="editForm.client_document"
                                    type="text"
                                    placeholder="8 u 11 dígitos"
                                    class="w-full block"
                                    @keydown.enter.prevent="lookupEditClient"
                                />
                                <Button type="button" @click="lookupEditClient"
                                    >BUSCAR</Button
                                >
                            </div>
                            <InputError :messages="editErrors.document" />
                        </div>
                        <div class="w-full md:col-span-2">
                            <label>Nombre del cliente / Razón Social</label>
                            <input
                                v-model="editForm.client_name"
                                type="text"
                                class="w-full block text-xs uppercase rounded-lg !p-1.5"
                            />
                            <InputError :messages="editErrors.client_name" />
                        </div>
                    </div>

                    <div>
                        <label>Tipo servicio</label>
                        <div class="flex flex-wrap items-center gap-2 mt-1">
                            <div v-for="t in SERVICE_TYPES" :key="t">
                                <input
                                    class="hidden peer"
                                    type="radio"
                                    name="edittype"
                                    :id="`edit_${t}`"
                                    :value="t"
                                    v-model="editForm.type"
                                />
                                <label
                                    :for="`edit_${t}`"
                                    class="inline-flex items-center cursor-pointer px-2.5 py-2 peer-checked:bg-neutral-600 dark:peer-checked:bg-neutral-700 border border-gray-300 dark:border-neutral-700 rounded-lg font-semibold text-[10px] peer-checked:text-white uppercase tracking-widest peer-hover:bg-neutral-500 peer-hover:text-white transition ease-in-out duration-150"
                                >
                                    {{ t }}
                                </label>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div>
                            <label>Teléfono</label>
                            <input
                                v-model="editForm.telefono"
                                type="text"
                                class="w-full block"
                            />
                            <InputError :messages="editErrors.telefono" />
                        </div>
                        <div>
                            <label>Código SLP</label>
                            <input
                                v-model="editForm.codigo_slp"
                                type="text"
                                class="w-full block"
                            />
                            <InputError :messages="editErrors.codigo_slp" />
                        </div>
                        <div>
                            <label>Precio</label>
                            <input
                                v-model="editForm.price"
                                type="number"
                                step="0.01"
                                class="w-full block"
                            />
                            <InputError :messages="editErrors.price" />
                        </div>
                        <div class="md:col-span-2">
                            <label>Dirección</label>
                            <input
                                v-model="editForm.direccion"
                                type="text"
                                class="w-full block"
                            />
                            <InputError :messages="editErrors.direccion" />
                        </div>
                        <div>
                            <label>Distrito (Ubigeo)</label>
                            <select v-model="editForm.ubigeo_id" class="w-full">
                                <option value="">SELECCIONAR...</option>
                                <option
                                    v-for="u in meta.ubigeos"
                                    :key="u.id"
                                    :value="String(u.id)"
                                >
                                    {{ u.departamento }} - {{ u.provincia }} -
                                    {{ u.distrito }}
                                </option>
                            </select>
                        </div>
                    </div>

                    <div class="mt-1">
                        <div class="grid grid-cols-2 gap-2 mb-2">
                            <div>
                                <label>Latitud</label>
                                <input
                                    v-model="editForm.latitude"
                                    type="text"
                                    class="w-full block"
                                />
                                <InputError :messages="editErrors.latitude" />
                            </div>
                            <div>
                                <label>Longitud</label>
                                <input
                                    v-model="editForm.longitude"
                                    type="text"
                                    class="w-full block"
                                />
                                <InputError :messages="editErrors.longitude" />
                            </div>
                        </div>
                        <div
                            class="relative w-full h-64 rounded-2xl overflow-hidden border border-gray-300 dark:border-neutral-700"
                        >
                            <div
                                id="edit-network-map"
                                class="w-full h-full z-0"
                            ></div>
                            <button
                                type="button"
                                :disabled="locating"
                                @click="locateMe('edit')"
                                title="Obtener mi ubicación actual"
                                class="absolute bottom-3 right-3 z-[400] w-9 h-9 rounded-xl bg-white dark:bg-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-neutral-600 shadow-lg flex items-center justify-center transition disabled:opacity-50"
                            >
                                <svg
                                    v-if="!locating"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke-width="2"
                                    stroke="currentColor"
                                    class="size-5"
                                >
                                    <path
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        d="M12 2v3m0 14v3m10-10h-3M5 12H2m16.364 0a6.364 6.364 0 1 1-12.728 0 6.364 6.364 0 0 1 12.728 0Zm-4.364 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"
                                    />
                                </svg>
                                <svg
                                    v-else
                                    class="size-4 animate-spin"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <circle
                                        class="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        stroke-width="4"
                                    ></circle>
                                    <path
                                        class="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8v8H4z"
                                    ></path>
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div
                        v-if="isFibra(editForm.type)"
                        class="grid grid-cols-2 md:grid-cols-4 gap-2 p-2.5 bg-gray-50 dark:bg-neutral-800 rounded-2xl border dark:border-neutral-700"
                    >
                        <div>
                            <label>OLT</label>
                            <select v-model="editForm.olt_id" class="w-full">
                                <option value="">Seleccionar OLT</option>
                                <option
                                    v-for="o in meta.olts"
                                    :key="o.id"
                                    :value="String(o.id)"
                                >
                                    {{ o.name }}
                                </option>
                            </select>
                        </div>
                        <div>
                            <label>Splitter</label>
                            <select
                                v-model="editForm.spliter_id"
                                class="w-full"
                            >
                                <option value="">Seleccionar Splitter</option>
                                <option
                                    v-for="s in editSpliters"
                                    :key="s.id"
                                    :value="String(s.id)"
                                >
                                    {{ s.name }}
                                </option>
                            </select>
                        </div>
                        <div>
                            <label>Caja NAP</label>
                            <select v-model="editForm.boxnav_id" class="w-full">
                                <option value="">Seleccionar Caja NAP</option>
                                <option
                                    v-for="b in editBoxnavs"
                                    :key="b.id"
                                    :value="String(b.id)"
                                >
                                    {{ b.name }}
                                </option>
                            </select>
                        </div>
                        <div>
                            <label>Puerto NAP</label>
                            <select
                                v-model="editForm.portboxnav_id"
                                class="w-full"
                            >
                                <option value="">Seleccionar Puerto</option>
                                <option
                                    v-for="p in editPorts"
                                    :key="p.id"
                                    :value="String(p.id)"
                                >
                                    {{ p.code }}
                                </option>
                            </select>
                        </div>
                    </div>
                    <div
                        v-else
                        class="p-2.5 bg-gray-50 dark:bg-neutral-800 rounded-2xl border dark:border-neutral-700"
                    >
                        <label>Antena</label>
                        <select v-model="editForm.antena_id" class="w-full">
                            <option value="">Seleccionar Antena...</option>
                            <option
                                v-for="a in meta.antenas"
                                :key="a.id"
                                :value="String(a.id)"
                            >
                                {{ a.name }}
                            </option>
                        </select>
                    </div>

                    <div
                        class="p-2.5 bg-gray-50 dark:bg-neutral-800 rounded-2xl border dark:border-neutral-700"
                    >
                        <div
                            class="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-2"
                        >
                            Credenciales MikroTik PPPoE (RouterOS v6.49.15)
                        </div>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                            <div>
                                <label>Usuario PPPoE</label>
                                <input
                                    v-model="editForm.pppoe_user"
                                    type="text"
                                    placeholder="Ej. cliente01"
                                    class="w-full block"
                                />
                            </div>
                            <div>
                                <label>Contraseña PPPoE</label>
                                <input
                                    v-model="editForm.pppoe_password"
                                    type="text"
                                    placeholder="••••••"
                                    class="w-full block"
                                />
                            </div>
                            <div>
                                <label>Perfil MikroTik</label>
                                <input
                                    v-model="editForm.pppoe_profile"
                                    list="pppoe-profiles-list"
                                    type="text"
                                    placeholder="default"
                                    class="w-full block"
                                />
                            </div>
                            <div>
                                <label>IP Remota (Opcional)</label>
                                <input
                                    v-model="editForm.pppoe_remote_address"
                                    type="text"
                                    placeholder="10.10.0.50"
                                    class="w-full block"
                                />
                            </div>
                        </div>
                    </div>

                    <div class="text-end mt-2">
                        <Button type="submit" :disabled="savingEdit">
                            {{ savingEdit ? "ACTUALIZANDO..." : "ACTUALIZAR" }}
                        </Button>
                    </div>
                </form>
            </template>
        </DialogModal>
    </AppLayout>
</template>
