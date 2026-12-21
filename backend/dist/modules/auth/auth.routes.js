"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const auth_controller_1 = require("./auth.controller");
const auth_1 = require("../../middlewares/auth");
const validateDto_1 = require("../../middlewares/validateDto");
const auth_dto_1 = require("./auth.dto");
const router = (0, express_1.Router)();
const controller = new auth_controller_1.AuthController();
const loginLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    max: 5,
    message: {
        message: 'Demasiados intentos de inicio de sesión. Por favor intenta en 1 minuto.',
        errors: { email: ['Demasiados intentos de inicio de sesión. Por favor intenta en 1 minuto.'] },
    },
});
router.post('/login', loginLimiter, (0, validateDto_1.validateDto)(auth_dto_1.loginDto), controller.login.bind(controller));
router.post('/two-factor-challenge', loginLimiter, (0, validateDto_1.validateDto)(auth_dto_1.twoFactorChallengeDto), controller.twoFactorChallenge.bind(controller));
router.post('/forgot-password', (0, validateDto_1.validateDto)(auth_dto_1.forgotPasswordDto), controller.forgotPassword.bind(controller));
router.post('/reset-password', (0, validateDto_1.validateDto)(auth_dto_1.resetPasswordDto), controller.resetPassword.bind(controller));
router.post('/logout', auth_1.requireAuth, controller.logout.bind(controller));
router.get('/me', auth_1.requireAuth, controller.me.bind(controller));
router.put('/profile', auth_1.requireAuth, (0, validateDto_1.validateDto)(auth_dto_1.updateProfileDto), controller.updateProfile.bind(controller));
router.put('/password', auth_1.requireAuth, (0, validateDto_1.validateDto)(auth_dto_1.updatePasswordDto), controller.updatePassword.bind(controller));
router.post('/confirm-password', auth_1.requireAuth, (0, validateDto_1.validateDto)(auth_dto_1.passwordConfirmDto), controller.confirmPassword.bind(controller));
router.post('/two-factor/enable', auth_1.requireAuth, controller.enableTwoFactor.bind(controller));
router.post('/two-factor/confirm', auth_1.requireAuth, (0, validateDto_1.validateDto)(auth_dto_1.confirmTwoFactorDto), controller.confirmTwoFactor.bind(controller));
router.delete('/two-factor', auth_1.requireAuth, controller.disableTwoFactor.bind(controller));
router.get('/two-factor/recovery-codes', auth_1.requireAuth, controller.recoveryCodes.bind(controller));
router.post('/two-factor/recovery-codes', auth_1.requireAuth, controller.regenerateRecoveryCodes.bind(controller));
router.get('/sessions', auth_1.requireAuth, controller.sessions.bind(controller));
router.post('/sessions/logout-others', auth_1.requireAuth, (0, validateDto_1.validateDto)(auth_dto_1.passwordConfirmDto), controller.logoutOtherSessions.bind(controller));
router.delete('/account', auth_1.requireAuth, (0, validateDto_1.validateDto)(auth_dto_1.passwordConfirmDto), controller.deleteAccount.bind(controller));
exports.default = router;
