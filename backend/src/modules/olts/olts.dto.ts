import { z } from 'zod';

export const createOltDto = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
  outs: z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});

export const updateOltDto = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
  outs: z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});

export const createSpliterDto = z.object({
  allspliters: z.boolean().optional().default(false),
  name: z.string().optional(),
  code: z.string().optional(),
  outs: z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
}).superRefine((data, ctx) => {
  if (!data.allspliters) {
    if (!data.name || data.name.trim().length < 3) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'El nombre debe tener al menos 3 caracteres.', path: ['name'] });
    }
    if (!data.code || data.code.trim().length < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'El código es requerido.', path: ['code'] });
    }
  }
});

export const updateSpliterDto = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
  direccion: z.string().max(255).nullable().optional(),
  outs: z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});

export const createBoxnavDto = z.object({
  allports: z.boolean().optional().default(false),
  name: z.string().optional(),
  code: z.string().optional(),
  outs: z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
  selectedPort: z.coerce.number().int().nullable().optional(),
}).superRefine((data, ctx) => {
  if (!data.allports) {
    if (!data.code || data.code.trim().length < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'El código es requerido.', path: ['code'] });
    }
  }
});

export const updateBoxnavDto = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.'),
  code: z.string().min(1, 'El código es requerido.'),
  outs: z.coerce.number().int().min(1, 'Debe tener al menos 1 salida.'),
});

export const createPortboxnavDto = z.object({
  code: z.string().trim().min(4, 'Mínimo 4 caracteres.').max(12, 'Máximo 12 caracteres.'),
});

export const updatePortDetailsDto = z.object({
  portType: z.enum(['olt', 'spliter', 'boxnav']),
  editingId: z.coerce.number().int(),
  editingNumber: z.coerce.number().int().nullable().optional(),
  editingAlias: z.string().max(255).nullable().optional(),
  editingDireccion: z.string().nullable().optional(),
});
