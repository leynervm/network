import { z } from 'zod';
import { validarFibra } from '../shared/date.helper';

export const equipoItemSchema = z.object({
  descripcionequipo: z.string().min(3, 'Mínimo 3 caracteres.'),
  tipoentrega: z.string().min(1, 'Tipo de entrega requerido.'),
  mac: z.string().nullable().optional().or(z.literal('')),
  priceequipo: z.coerce.number().min(0),
});

export const createNetworkDto = z
  .object({
    date: z.string().min(1, 'La fecha es requerida.'),
    document: z.string().regex(/^(?:\d{8}|\d{11})$/, 'El documento debe tener 8 o 11 dígitos.'),
    name: z.string().min(6, 'El nombre debe tener al menos 6 caracteres.'),
    codigo_slp: z.string().max(255).nullable().optional().or(z.literal('')),
    telefono: z.string().regex(/^\d{9}$/, 'El teléfono debe tener 9 dígitos.').nullable().optional().or(z.literal('')),
    location: z.string().min(3, 'La ubicación debe tener al menos 3 caracteres.').max(255),
    descripcion: z.string().nullable().optional().or(z.literal('')),
    portnumber: z.string().nullable().optional(),
    type: z.string().min(1, 'El tipo de servicio es requerido.'),
    price: z.coerce.number().min(0, 'El precio es requerido.'),
    direccion: z.string().min(6, 'La dirección debe tener al menos 6 caracteres.'),
    latitude: z.string().min(1, 'La latitud es requerida.'),
    longitude: z.string().min(1, 'La longitud es requerida.'),
    zoom: z.coerce.string().nullable().optional(),
    client_id: z.coerce.number().int().nullable().optional(),
    ubigeo_id: z.coerce.number().int().min(1, 'El distrito/ubigeo es requerido.'),
    antena_id: z.coerce.number().int().nullable().optional(),
    olt_id: z.coerce.number().int().nullable().optional(),
    spliter_id: z.coerce.number().int().nullable().optional(),
    boxnav_id: z.coerce.number().int().nullable().optional(),
    portboxnav_id: z.coerce.number().int().nullable().optional(),
    addequipament: z.boolean().optional().default(false),
    equipos: z.array(equipoItemSchema).optional().default([]),
    pppoe_user: z.string().max(100).nullable().optional().or(z.literal('')),
    pppoe_password: z.string().max(100).nullable().optional().or(z.literal('')),
    pppoe_profile: z.string().max(100).nullable().optional().or(z.literal('')),
    pppoe_service: z.string().max(50).nullable().optional().or(z.literal('')),
    pppoe_remote_address: z.string().max(45).nullable().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (validarFibra(data.type)) {
      if (!data.portboxnav_id) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Debe seleccionar un puerto NAP.', path: ['portboxnav_id'] });
      }
    } else {
      if (!data.antena_id) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Debe seleccionar una antena.', path: ['antena_id'] });
      }
    }
  });

export const updateNetworkDto = z
  .object({
    client_name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.'),
    codigo_slp: z.string().max(255).nullable().optional().or(z.literal('')),
    telefono: z.string().regex(/^\d{9}$/, 'El teléfono debe tener 9 dígitos.'),
    location: z.string().min(3).max(255),
    type: z.string().min(1),
    price: z.coerce.number().min(0),
    direccion: z.string().min(6, 'Mínimo 6 caracteres.'),
    latitude: z.string().min(1),
    longitude: z.string().min(1),
    zoom: z.coerce.string().nullable().optional(),
    ubigeo_id: z.coerce.number().int().nullable().optional(),
    antena_id: z.coerce.number().int().nullable().optional(),
    portboxnav_id: z.coerce.number().int().nullable().optional(),
    pppoe_user: z.string().max(100).nullable().optional().or(z.literal('')),
    pppoe_password: z.string().max(100).nullable().optional().or(z.literal('')),
    pppoe_profile: z.string().max(100).nullable().optional().or(z.literal('')),
    pppoe_service: z.string().max(50).nullable().optional().or(z.literal('')),
    pppoe_remote_address: z.string().max(45).nullable().optional().or(z.literal('')),
  });

export const createEquipoDto = z.object({
  descripcion: z.string().min(3, 'La descripción debe tener al menos 3 caracteres.'),
  type: z.string().min(1, 'El tipo es requerido.'),
  price: z.coerce.number().min(0),
  mac: z.string().nullable().optional().or(z.literal('')),
});
