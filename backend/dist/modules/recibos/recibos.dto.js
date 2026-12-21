"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.payReciboDto = exports.createSingleReciboDto = exports.createBulkReciboDto = void 0;
const zod_1 = require("zod");
exports.createBulkReciboDto = zod_1.z.object({
    month: zod_1.z.string().regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM.'),
    seriepago_id: zod_1.z.coerce.number().int().min(1, 'Seleccione una serie de pago.'),
    searchuser: zod_1.z.coerce.number().int().min(1, 'Seleccione un usuario.'),
    type: zod_1.z.string().min(1, 'Seleccione el tipo de servicio.'),
    ubigeo_id: zod_1.z.coerce.number().int().nullable().optional(),
    direccion: zod_1.z.string().nullable().optional(),
});
exports.createSingleReciboDto = zod_1.z.object({
    network_id: zod_1.z.coerce.number().int().min(1),
    month: zod_1.z.string().regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM.'),
    seriepago_id: zod_1.z.coerce.number().int().min(1, 'Seleccione una serie de pago.'),
    amount: zod_1.z.coerce.number().gt(0, 'El monto debe ser mayor a 0.'),
    seriecompleta: zod_1.z.string().min(6, 'La serie completa es requerida.'),
});
exports.payReciboDto = zod_1.z.object({
    formapay_id: zod_1.z.coerce.number().int().min(1, 'Seleccione una forma de pago.'),
    descuento: zod_1.z.coerce.number().min(0, 'El descuento no puede ser negativo.').default(0),
    codetransferencia: zod_1.z.string().trim().min(3, 'Mínimo 3 caracteres.').nullable().optional().or(zod_1.z.literal('')),
    detalle: zod_1.z.string().nullable().optional().or(zod_1.z.literal('')),
});
