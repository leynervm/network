"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const auth_service_1 = require("./auth.service");
const env_1 = require("../../config/env");
const authService = new auth_service_1.AuthService();
function setAuthCookie(res, token, remember = false) {
    res.cookie(env_1.env.jwt.cookieName, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: env_1.env.nodeEnv === 'production',
        maxAge: (remember ? 30 : 7) * 24 * 60 * 60 * 1000,
        path: '/',
    });
}
class AuthController {
    async login(req, res, next) {
        try {
            const { email, password, remember } = req.body;
            const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
            const ua = req.headers['user-agent'] || 'Unknown';
            const result = await authService.login(email, password, Boolean(remember), ip, ua);
            if (result.two_factor) {
                res.json({ two_factor: true, challenge_token: result.challenge_token });
                return;
            }
            setAuthCookie(res, result.token, Boolean(remember));
            res.json({ two_factor: false, user: result.user });
        }
        catch (err) {
            next(err);
        }
    }
    async twoFactorChallenge(req, res, next) {
        try {
            const { challenge_token, code, recovery_code } = req.body;
            const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
            const ua = req.headers['user-agent'] || 'Unknown';
            const result = await authService.verifyTwoFactorChallenge(challenge_token, code, recovery_code, ip, ua);
            setAuthCookie(res, result.token);
            res.json({ user: result.user });
        }
        catch (err) {
            next(err);
        }
    }
    async logout(req, res, next) {
        try {
            await authService.logout(req.sessionId);
            res.clearCookie(env_1.env.jwt.cookieName, { path: '/' });
            res.json({ message: 'Sesión cerrada.' });
        }
        catch (err) {
            next(err);
        }
    }
    async me(req, res) {
        res.json({ user: req.authUser });
    }
    async forgotPassword(req, res, next) {
        try {
            const result = await authService.forgotPassword(req.body.email);
            res.json(result);
        }
        catch (err) {
            next(err);
        }
    }
    async resetPassword(req, res, next) {
        try {
            const result = await authService.resetPassword(req.body.token, req.body.email, req.body.password);
            res.json(result);
        }
        catch (err) {
            next(err);
        }
    }
    async updateProfile(req, res, next) {
        try {
            const user = await authService.updateProfile(req.authUser.id, req.body.name, req.body.email);
            res.json({ user });
        }
        catch (err) {
            next(err);
        }
    }
    async updatePassword(req, res, next) {
        try {
            await authService.updatePassword(req.authUser.id, req.body.current_password, req.body.password);
            res.json({ message: 'Contraseña actualizada.' });
        }
        catch (err) {
            next(err);
        }
    }
    async confirmPassword(req, res, next) {
        try {
            await authService.confirmPassword(req.authUser.id, req.body.password);
            res.json({ confirmed: true });
        }
        catch (err) {
            next(err);
        }
    }
    async enableTwoFactor(req, res, next) {
        try {
            const data = await authService.enableTwoFactor(req.authUser.id);
            res.json(data);
        }
        catch (err) {
            next(err);
        }
    }
    async confirmTwoFactor(req, res, next) {
        try {
            const data = await authService.confirmTwoFactor(req.authUser.id, req.body.code);
            res.json(data);
        }
        catch (err) {
            next(err);
        }
    }
    async disableTwoFactor(req, res, next) {
        try {
            await authService.disableTwoFactor(req.authUser.id);
            res.json({ disabled: true });
        }
        catch (err) {
            next(err);
        }
    }
    async recoveryCodes(req, res, next) {
        try {
            const codes = await authService.getRecoveryCodes(req.authUser.id);
            res.json({ recovery_codes: codes });
        }
        catch (err) {
            next(err);
        }
    }
    async regenerateRecoveryCodes(req, res, next) {
        try {
            const codes = await authService.regenerateRecoveryCodes(req.authUser.id);
            res.json({ recovery_codes: codes });
        }
        catch (err) {
            next(err);
        }
    }
    async sessions(req, res, next) {
        try {
            const sessions = await authService.getBrowserSessions(req.authUser.id, req.sessionId);
            res.json({ sessions });
        }
        catch (err) {
            next(err);
        }
    }
    async logoutOtherSessions(req, res, next) {
        try {
            await authService.logoutOtherBrowserSessions(req.authUser.id, req.body.password, req.sessionId);
            res.json({ message: 'Otras sesiones cerradas.' });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteAccount(req, res, next) {
        try {
            await authService.deleteAccount(req.authUser.id, req.body.password);
            res.clearCookie(env_1.env.jwt.cookieName, { path: '/' });
            res.json({ message: 'Cuenta eliminada.' });
        }
        catch (err) {
            next(err);
        }
    }
}
exports.AuthController = AuthController;
