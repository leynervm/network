"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEquipoDto = exports.updateNetworkDto = exports.createNetworkDto = exports.equipoItemSchema = void 0;
const zod_1 = require("zod");
const date_helper_1 = require("../shared/date.helper");
exports.equipoItemSchema = zod_1.z.object({
    descripcionequipo: zod_1.z.string().min(3, 'Mínimo 3 caracteres.'),
    tipoentrega: zod_1.z.string().min(1, 'Tipo de entrega requerido.'),
    mac: zod_1.z.string().nullable().optional().or(zod_1.z.literal('')),
    priceequipo: zod_1.z.coerce.number().min(0),
});
exports.createNetworkDto = zod_1.z
    .object({
    date: zod_1.z.string().min(1, 'La fecha es requerida.'),
    document: zod_1.z.string().regex(/^(?:\d{8}|\d{11})$/, 'El documento debe tener 8 o 11 dígitos.'),
    name: zod_1.z.string().min(6, 'El nombre debe tener al menos 6 caracteres.'),
    codigo_slp: zod_1.z.string().max(255).nullable().optional().or(zod_1.z.literal('')),
    telefono: zod_1.z.string().regex(/^\d{9}$/, 'El teléfono debe tener 9 dígitos.').nullable().optional().or(zod_1.z.literal('')),
    location: zod_1.z.string().min(3, 'La ubicación debe tener al menos 3 caracteres.').max(255),
    descripcion: zod_1.z.string().nullable().optional().or(zod_1.z.literal('')),
    portnumber: zod_1.z.string().nullable().optional(),
    type: zod_1.z.string().min(1, 'El tipo de servicio es requerido.'),
    price: zod_1.z.coerce.number().min(0, 'El precio es requerido.'),
    direccion: zod_1.z.string().min(6, 'La dirección debe tener al menos 6 caracteres.'),
    latitude: zod_1.z.string().min(1, 'La latitud es requerida.'),
    longitude: zod_1.z.string().min(1, 'La longitud es requerida.'),
    zoom: zod_1.z.coerce.string().nullable().optional(),
    client_id: zod_1.z.coerce.number().int().nullable().optional(),
    ubigeo_id: zod_1.z.coerce.number().int().min(1, 'El distrito/ubigeo es requerido.'),
    antena_id: zod_1.z.coerce.number().int().nullable().optional(),
    olt_id: zod_1.z.coerce.number().int().nullable().optional(),
    spliter_id: zod_1.z.coerce.number().int().nullable().optional(),
    boxnav_id: zod_1.z.coerce.number().int().nullable().optional(),
    portboxnav_id: zod_1.z.coerce.number().int().nullable().optional(),
    addequipament: zod_1.z.boolean().optional().default(false),
    equipos: zod_1.z.array(exports.equipoItemSchema).optional().default([]),
    pppoe_user: zod_1.z.string().max(100).nullable().optional().or(zod_1.z.literal('')),
    pppoe_password: zod_1.z.string().max(100).nullable().optional().or(zod_1.z.literal('')),
    pppoe_profile: zod_1.z.string().max(100).nullable().optional().or(zod_1.z.literal('')),
    pppoe_service: zod_1.z.string().max(50).nullable().optional().or(zod_1.z.literal('')),
    pppoe_remote_address: zod_1.z.string().max(45).nullable().optional().or(zod_1.z.literal('')),
})
    .superRefine((data, ctx) => {
    if ((0, date_helper_1.validarFibra)(data.type)) {
        if (!data.portboxnav_id) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'Debe seleccionar un puerto NAP.', path: ['portboxnav_id'] });
        }
    }
    else {
        if (!data.antena_id) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'Debe seleccionar una antena.', path: ['antena_id'] });
        }
    }
});
exports.updateNetworkDto = zod_1.z
    .object({
    client_name: zod_1.z.string().min(3, 'El nombre debe tener al menos 3 caracteres.'),
    codigo_slp: zod_1.z.string().max(255).nullable().optional().or(zod_1.z.literal('')),
    telefono: zod_1.z.string().regex(/^\d{9}$/, 'El teléfono debe tener 9 dígitos.'),
    location: zod_1.z.string().min(3).max(255),
    type: zod_1.z.string().min(1),
    price: zod_1.z.coerce.number().min(0),
    direccion: zod_1.z.string().min(6, 'Mínimo 6 caracteres.'),
    latitude: zod_1.z.string().min(1),
    longitude: zod_1.z.string().min(1),
    zoom: zod_1.z.coerce.string().nullable().optional(),
    ubigeo_id: zod_1.z.coerce.number().int().nullable().optional(),
    antena_id: zod_1.z.coerce.number().int().nullable().optional(),
    portboxnav_id: zod_1.z.coerce.number().int().nullable().optional(),
    pppoe_user: zod_1.z.string().max(100).nullable().optional().or(zod_1.z.literal('')),
    pppoe_password: zod_1.z.string().max(100).nullable().optional().or(zod_1.z.literal('')),
    pppoe_profile: zod_1.z.string().max(100).nullable().optional().or(zod_1.z.literal('')),
    pppoe_service: zod_1.z.string().max(50).nullable().optional().or(zod_1.z.literal('')),
    pppoe_remote_address: zod_1.z.string().max(45).nullable().optional().or(zod_1.z.literal('')),
});
exports.createEquipoDto = zod_1.z.object({
    descripcion: zod_1.z.string().min(3, 'La descripción debe tener al menos 3 caracteres.'),
    type: zod_1.z.string().min(1, 'El tipo es requerido.'),
    price: zod_1.z.coerce.number().min(0),
    mac: zod_1.z.string().nullable().optional().or(zod_1.z.literal('')),
});
