"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePortDetailsDto = exports.createPortboxnavDto = exports.updateBoxnavDto = exports.createBoxnavDto = exports.updateSpliterDto = exports.createSpliterDto = exports.updateOltDto = exports.createOltDto = void 0;
const zod_1 = require("zod");
exports.createOltDto = zod_1.z.object({
    name: zod_1.z.string().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
    outs: zod_1.z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});
exports.updateOltDto = zod_1.z.object({
    name: zod_1.z.string().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
    outs: zod_1.z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});
exports.createSpliterDto = zod_1.z.object({
    allspliters: zod_1.z.boolean().optional().default(false),
    name: zod_1.z.string().optional(),
    code: zod_1.z.string().optional(),
    outs: zod_1.z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
}).superRefine((data, ctx) => {
    if (!data.allspliters) {
        if (!data.name || data.name.trim().length < 3) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'El nombre debe tener al menos 3 caracteres.', path: ['name'] });
        }
        if (!data.code || data.code.trim().length < 1) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'El código es requerido.', path: ['code'] });
        }
    }
});
exports.updateSpliterDto = zod_1.z.object({
    name: zod_1.z.string().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
    direccion: zod_1.z.string().max(255).nullable().optional(),
    outs: zod_1.z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});
exports.createBoxnavDto = zod_1.z.object({
    allports: zod_1.z.boolean().optional().default(false),
    name: zod_1.z.string().optional(),
    code: zod_1.z.string().optional(),
    outs: zod_1.z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
    selectedPort: zod_1.z.coerce.number().int().nullable().optional(),
}).superRefine((data, ctx) => {
    if (!data.allports) {
        if (!data.code || data.code.trim().length < 1) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'El código es requerido.', path: ['code'] });
        }
    }
});
exports.updateBoxnavDto = zod_1.z.object({
    name: zod_1.z.string().min(3, 'El nombre debe tener al menos 3 caracteres.'),
    code: zod_1.z.string().min(1, 'El código es requerido.'),
    outs: zod_1.z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});
exports.createPortboxnavDto = zod_1.z.object({
    code: zod_1.z.string().trim().min(4, 'Mínimo 4 caracteres.').max(12, 'Máximo 12 caracteres.'),
});
exports.updatePortDetailsDto = zod_1.z.object({
    portType: zod_1.z.enum(['olt', 'spliter', 'boxnav']),
    editingId: zod_1.z.coerce.number().int(),
    editingNumber: zod_1.z.coerce.number().int().nullable().optional(),
    editingAlias: zod_1.z.string().max(255).nullable().optional(),
    editingDireccion: zod_1.z.string().nullable().optional(),
});
