import { z } from 'zod';

export const createBulkReciboDto = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM.'),
  seriepago_id: z.coerce.number().int().min(1, 'Seleccione una serie de pago.'),
  searchuser: z.coerce.number().int().min(1, 'Seleccione un usuario.'),
  type: z.string().min(1, 'Seleccione el tipo de servicio.'),
  ubigeo_id: z.coerce.number().int().nullable().optional(),
  direccion: z.string().nullable().optional(),
});

export const createSingleReciboDto = z.object({
  network_id: z.coerce.number().int().min(1),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'El mes debe tener formato YYYY-MM.'),
  seriepago_id: z.coerce.number().int().min(1, 'Seleccione una serie de pago.'),
  amount: z.coerce.number().gt(0, 'El monto debe ser mayor a 0.'),
  seriecompleta: z.string().min(6, 'La serie completa es requerida.'),
});

export const payReciboDto = z.object({
  formapay_id: z.coerce.number().int().min(1, 'Seleccione una forma de pago.'),
  descuento: z.coerce.number().min(0, 'El descuento no puede ser negativo.').default(0),
  codetransferencia: z.string().trim().min(3, 'Mínimo 3 caracteres.').nullable().optional().or(z.literal('')),
  detalle: z.string().nullable().optional().or(z.literal('')),
});
