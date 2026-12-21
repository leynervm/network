"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const otplib_1 = require("otplib");
const qrcode_1 = __importDefault(require("qrcode"));
const typeorm_1 = require("typeorm");
const data_source_1 = require("../../config/data-source");
const env_1 = require("../../config/env");
const User_1 = require("../../database/entities/User");
const Session_1 = require("../../database/entities/Session");
const PasswordReset_1 = require("../../database/entities/PasswordReset");
const errorHandler_1 = require("../../middlewares/errorHandler");
const systemAccess_service_1 = require("../shared/systemAccess.service");
function normalizePhpBcrypt(hash) {
    return hash.startsWith('$2y$') ? '$2a$' + hash.slice(4) : hash;
}
class AuthService {
    userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
    sessionRepo = data_source_1.AppDataSource.getRepository(Session_1.Session);
    resetRepo = data_source_1.AppDataSource.getRepository(PasswordReset_1.PasswordReset);
    async checkSystemAccess() {
        const state = await (0, systemAccess_service_1.getSystemAccessState)();
        if (!state.hasAccess) {
            throw new errorHandler_1.ValidationError({
                acceso: [state.message],
            });
        }
    }
    async createSessionAndToken(user, ipAddress, userAgent, remember) {
        const sessionId = crypto_1.default.randomBytes(32).toString('hex');
        const session = this.sessionRepo.create({
            id: sessionId,
            user_id: Number(user.id),
            ip_address: ipAddress,
            user_agent: userAgent,
            payload: JSON.stringify({ email: user.email }),
            last_activity: Math.floor(Date.now() / 1000),
        });
        await this.sessionRepo.save(session);
        const token = jsonwebtoken_1.default.sign({ userId: Number(user.id), sessionId }, env_1.env.jwt.secret, { expiresIn: remember ? '30d' : env_1.env.jwt.expiresIn });
        return { token, sessionId };
    }
    formatAuthUser(user) {
        const roleNames = (user.roles || []).map((r) => r.name);
        const permSet = new Set();
        for (const p of user.permissions || []) {
            permSet.add(p.name);
        }
        for (const r of user.roles || []) {
            for (const p of r.permissions || []) {
                permSet.add(p.name);
            }
        }
        return {
            id: Number(user.id),
            name: user.name,
            email: user.email,
            is_admin: user.is_admin,
            two_factor_enabled: Boolean(user.two_factor_secret && user.two_factor_confirmed_at),
            roles: roleNames,
            permissions: Array.from(permSet),
        };
    }
    async login(email, password, remember, ip, ua) {
        await this.checkSystemAccess();
        const normalizedEmail = email.toLowerCase().trim();
        const user = await this.userRepo.findOne({
            where: { email: normalizedEmail },
            relations: ['roles', 'roles.permissions', 'permissions'],
        });
        if (!user || !(await bcryptjs_1.default.compare(password, normalizePhpBcrypt(user.password)))) {
            throw new errorHandler_1.ValidationError({
                email: ['Estas credenciales no coinciden con nuestros registros.'],
            });
        }
        if (user.two_factor_secret && user.two_factor_confirmed_at) {
            const challengeToken = jsonwebtoken_1.default.sign({ userId: Number(user.id), purpose: '2fa', remember }, env_1.env.jwt.secret, { expiresIn: '10m' });
            return { two_factor: true, challenge_token: challengeToken };
        }
        const { token } = await this.createSessionAndToken(user, ip, ua, remember);
        return {
            two_factor: false,
            token,
            user: this.formatAuthUser(user),
        };
    }
    async verifyTwoFactorChallenge(challengeToken, code, recoveryCode, ip, ua) {
        let payload;
        try {
            payload = jsonwebtoken_1.default.verify(challengeToken, env_1.env.jwt.secret);
            if (payload.purpose !== '2fa')
                throw new Error('Invalid purpose');
        }
        catch {
            throw new errorHandler_1.ValidationError({
                code: ['El desafío de autenticación ha expirado. Inicia sesión nuevamente.'],
            });
        }
        const user = await this.userRepo.findOne({
            where: { id: payload.userId },
            relations: ['roles', 'roles.permissions', 'permissions'],
        });
        if (!user || !user.two_factor_secret) {
            throw new errorHandler_1.ValidationError({ code: ['Usuario no válido para 2FA.'] });
        }
        let valid = false;
        if (code && code.trim()) {
            valid = otplib_1.authenticator.verify({ token: code.trim(), secret: user.two_factor_secret });
        }
        else if (recoveryCode && recoveryCode.trim()) {
            const codes = user.two_factor_recovery_codes
                ? JSON.parse(user.two_factor_recovery_codes)
                : [];
            const idx = codes.indexOf(recoveryCode.trim());
            if (idx !== -1) {
                valid = true;
                codes.splice(idx, 1);
                user.two_factor_recovery_codes = JSON.stringify(codes);
                await this.userRepo.save(user);
            }
        }
        if (!valid) {
            throw new errorHandler_1.ValidationError({
                code: ['El código de autenticación proporcionado no es válido.'],
            });
        }
        const { token } = await this.createSessionAndToken(user, ip, ua, Boolean(payload.remember));
        return { token, user: this.formatAuthUser(user) };
    }
    async logout(sessionId) {
        if (sessionId) {
            await this.sessionRepo.delete({ id: sessionId });
        }
    }
    async forgotPassword(email) {
        const normalizedEmail = email.toLowerCase().trim();
        const user = await this.userRepo.findOne({ where: { email: normalizedEmail } });
        if (!user) {
            throw new errorHandler_1.ValidationError({
                email: ['No podemos encontrar un usuario con esa dirección de correo electrónico.'],
            });
        }
        const token = crypto_1.default.randomBytes(32).toString('hex');
        await this.resetRepo.delete({ email: normalizedEmail });
        await this.resetRepo.save(this.resetRepo.create({
            email: normalizedEmail,
            token,
            created_at: new Date(),
        }));
        return {
            status: 'Hemos enviado un enlace para restablecer tu contraseña.',
            reset_token: env_1.env.nodeEnv === 'development' ? token : undefined,
        };
    }
    async resetPassword(token, email, password) {
        const normalizedEmail = email.toLowerCase().trim();
        const resetRecord = await this.resetRepo.findOne({
            where: { email: normalizedEmail, token },
        });
        if (!resetRecord) {
            throw new errorHandler_1.ValidationError({
                email: ['Este token de restablecimiento de contraseña no es válido.'],
            });
        }
        const user = await this.userRepo.findOne({ where: { email: normalizedEmail } });
        if (!user) {
            throw new errorHandler_1.ValidationError({
                email: ['No podemos encontrar un usuario con esa dirección de correo electrónico.'],
            });
        }
        user.password = await bcryptjs_1.default.hash(password, 10);
        await this.userRepo.save(user);
        await this.resetRepo.delete({ email: normalizedEmail });
        return { status: 'Tu contraseña ha sido restablecida.' };
    }
    async updateProfile(userId, name, email) {
        const normalizedEmail = email.toLowerCase().trim();
        const existing = await this.userRepo.findOne({
            where: { email: normalizedEmail, id: (0, typeorm_1.Not)(userId) },
        });
        if (existing) {
            throw new errorHandler_1.ValidationError({
                email: ['El correo electrónico ya está en uso por otro usuario.'],
            });
        }
        const user = await this.userRepo.findOneOrFail({
            where: { id: userId },
            relations: ['roles', 'roles.permissions', 'permissions'],
        });
        user.name = name.trim();
        user.email = normalizedEmail;
        await this.userRepo.save(user);
        return this.formatAuthUser(user);
    }
    async updatePassword(userId, currentPassword, newPassword) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        const matches = await bcryptjs_1.default.compare(currentPassword, normalizePhpBcrypt(user.password));
        if (!matches) {
            throw new errorHandler_1.ValidationError({
                current_password: ['La contraseña proporcionada no coincide con tu contraseña actual.'],
            });
        }
        user.password = await bcryptjs_1.default.hash(newPassword, 10);
        await this.userRepo.save(user);
    }
    async confirmPassword(userId, password) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        const matches = await bcryptjs_1.default.compare(password, normalizePhpBcrypt(user.password));
        if (!matches) {
            throw new errorHandler_1.ValidationError({
                password: ['Esta contraseña no coincide con nuestros registros.'],
            });
        }
        return true;
    }
    async enableTwoFactor(userId) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        const secret = otplib_1.authenticator.generateSecret();
        const recoveryCodes = Array.from({ length: 8 }, () => `${crypto_1.default.randomBytes(5).toString('hex')}-${crypto_1.default.randomBytes(5).toString('hex')}`);
        user.two_factor_secret = secret;
        user.two_factor_recovery_codes = JSON.stringify(recoveryCodes);
        user.two_factor_confirmed_at = null;
        await this.userRepo.save(user);
        const otpauthUrl = otplib_1.authenticator.keyuri(user.email, env_1.env.appName, secret);
        const qrSvg = await qrcode_1.default.toString(otpauthUrl, { type: 'svg' });
        return {
            secret,
            qr_svg: qrSvg,
            recovery_codes: recoveryCodes,
        };
    }
    async confirmTwoFactor(userId, code) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        if (!user.two_factor_secret) {
            throw new errorHandler_1.AppError('2FA no ha sido habilitado.', 400);
        }
        const valid = otplib_1.authenticator.verify({ token: code.trim(), secret: user.two_factor_secret });
        if (!valid) {
            throw new errorHandler_1.ValidationError({
                code: ['El código de autenticación de dos factores proporcionado no es válido.'],
            });
        }
        user.two_factor_confirmed_at = new Date();
        await this.userRepo.save(user);
        return {
            confirmed: true,
            recovery_codes: user.two_factor_recovery_codes
                ? JSON.parse(user.two_factor_recovery_codes)
                : [],
        };
    }
    async disableTwoFactor(userId) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        user.two_factor_secret = null;
        user.two_factor_recovery_codes = null;
        user.two_factor_confirmed_at = null;
        await this.userRepo.save(user);
    }
    async getRecoveryCodes(userId) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        return user.two_factor_recovery_codes ? JSON.parse(user.two_factor_recovery_codes) : [];
    }
    async regenerateRecoveryCodes(userId) {
        const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
        const recoveryCodes = Array.from({ length: 8 }, () => `${crypto_1.default.randomBytes(5).toString('hex')}-${crypto_1.default.randomBytes(5).toString('hex')}`);
        user.two_factor_recovery_codes = JSON.stringify(recoveryCodes);
        await this.userRepo.save(user);
        return recoveryCodes;
    }
    async getBrowserSessions(userId, currentSessionId) {
        const sessions = await this.sessionRepo.find({
            where: { user_id: userId },
            order: { last_activity: 'DESC' },
        });
        return sessions.map((s) => ({
            id: s.id,
            ip_address: s.ip_address || '127.0.0.1',
            user_agent: s.user_agent || 'Desconocido',
            is_current_device: s.id === currentSessionId,
            last_active: new Date(s.last_activity * 1000).toISOString(),
        }));
    }
    async logoutOtherBrowserSessions(userId, password, currentSessionId) {
        await this.confirmPassword(userId, password);
        if (currentSessionId) {
            await this.sessionRepo.delete({ user_id: userId, id: (0, typeorm_1.Not)(currentSessionId) });
        }
        else {
            await this.sessionRepo.delete({ user_id: userId });
        }
    }
    async deleteAccount(userId, password) {
        await this.confirmPassword(userId, password);
        const user = await this.userRepo.findOneOrFail({
            where: { id: userId },
            relations: ['roles'],
        });
        if (user.email === 'admin@gmail.com' || user.roles.some((r) => r.name === 'admin')) {
            throw new errorHandler_1.AppError('El usuario administrador principal (admin@gmail.com) está protegido por el sistema y no puede ser eliminado.', 403);
        }
        await this.sessionRepo.delete({ user_id: userId });
        await this.userRepo.delete({ id: userId });
    }
}
exports.AuthService = AuthService;
