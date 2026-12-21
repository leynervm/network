import { z } from 'zod';

export const loginDto = z.object({
  email: z.string().email('El correo electrónico no es válido.'),
  password: z.string().min(1, 'La contraseña es requerida.'),
  remember: z.boolean().optional().default(false),
});

export const twoFactorChallengeDto = z.object({
  challenge_token: z.string().min(1, 'Token de desafío requerido.'),
  code: z.string().optional(),
  recovery_code: z.string().optional(),
});

export const forgotPasswordDto = z.object({
  email: z.string().email('El correo electrónico no es válido.'),
});

export const resetPasswordDto = z.object({
  token: z.string().min(1, 'El token es requerido.'),
  email: z.string().email('El correo electrónico no es válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
  password_confirmation: z.string().min(8),
}).refine((data) => data.password === data.password_confirmation, {
  message: 'Las contraseñas no coinciden.',
  path: ['password_confirmation'],
});

export const updateProfileDto = z.object({
  name: z.string().min(1, 'El nombre es requerido.').max(255),
  email: z.string().email('El correo electrónico no es válido.').max(255),
});

export const updatePasswordDto = z.object({
  current_password: z.string().min(1, 'La contraseña actual es requerida.'),
  password: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.'),
  password_confirmation: z.string().min(8),
}).refine((data) => data.password === data.password_confirmation, {
  message: 'La confirmación de contraseña no coincide.',
  path: ['password_confirmation'],
});

export const confirmTwoFactorDto = z.object({
  code: z.string().min(6, 'El código debe tener 6 dígitos.'),
});

export const passwordConfirmDto = z.object({
  password: z.string().min(1, 'La contraseña es requerida.'),
});
