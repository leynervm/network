"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.passwordConfirmDto = exports.confirmTwoFactorDto = exports.updatePasswordDto = exports.updateProfileDto = exports.resetPasswordDto = exports.forgotPasswordDto = exports.twoFactorChallengeDto = exports.loginDto = void 0;
const zod_1 = require("zod");
exports.loginDto = zod_1.z.object({
    email: zod_1.z.string().email('El correo electrónico no es válido.'),
    password: zod_1.z.string().min(1, 'La contraseña es requerida.'),
    remember: zod_1.z.boolean().optional().default(false),
});
exports.twoFactorChallengeDto = zod_1.z.object({
    challenge_token: zod_1.z.string().min(1, 'Token de desafío requerido.'),
    code: zod_1.z.string().optional(),
    recovery_code: zod_1.z.string().optional(),
});
exports.forgotPasswordDto = zod_1.z.object({
    email: zod_1.z.string().email('El correo electrónico no es válido.'),
});
exports.resetPasswordDto = zod_1.z.object({
    token: zod_1.z.string().min(1, 'El token es requerido.'),
    email: zod_1.z.string().email('El correo electrónico no es válido.'),
    password: zod_1.z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
    password_confirmation: zod_1.z.string().min(8),
}).refine((data) => data.password === data.password_confirmation, {
    message: 'Las contraseñas no coinciden.',
    path: ['password_confirmation'],
});
exports.updateProfileDto = zod_1.z.object({
    name: zod_1.z.string().min(1, 'El nombre es requerido.').max(255),
    email: zod_1.z.string().email('El correo electrónico no es válido.').max(255),
});
exports.updatePasswordDto = zod_1.z.object({
    current_password: zod_1.z.string().min(1, 'La contraseña actual es requerida.'),
    password: zod_1.z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.'),
    password_confirmation: zod_1.z.string().min(8),
}).refine((data) => data.password === data.password_confirmation, {
    message: 'La confirmación de contraseña no coincide.',
    path: ['password_confirmation'],
});
exports.confirmTwoFactorDto = zod_1.z.object({
    code: zod_1.z.string().min(6, 'El código debe tener 6 dígitos.'),
});
exports.passwordConfirmDto = zod_1.z.object({
    password: zod_1.z.string().min(1, 'La contraseña es requerida.'),
});
