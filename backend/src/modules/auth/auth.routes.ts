import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from './auth.controller';
import { requireAuth } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import {
  loginDto,
  twoFactorChallengeDto,
  forgotPasswordDto,
  resetPasswordDto,
  updateProfileDto,
  updatePasswordDto,
  confirmTwoFactorDto,
  passwordConfirmDto,
} from './auth.dto';

const router = Router();
const controller = new AuthController();

const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: {
    message: 'Demasiados intentos de inicio de sesión. Por favor intenta en 1 minuto.',
    errors: { email: ['Demasiados intentos de inicio de sesión. Por favor intenta en 1 minuto.'] },
  },
});

router.post('/login', loginLimiter, validateDto(loginDto), controller.login.bind(controller));
router.post('/two-factor-challenge', loginLimiter, validateDto(twoFactorChallengeDto), controller.twoFactorChallenge.bind(controller));
router.post('/forgot-password', validateDto(forgotPasswordDto), controller.forgotPassword.bind(controller));
router.post('/reset-password', validateDto(resetPasswordDto), controller.resetPassword.bind(controller));

router.post('/logout', requireAuth, controller.logout.bind(controller));
router.get('/me', requireAuth, controller.me.bind(controller));
router.put('/profile', requireAuth, validateDto(updateProfileDto), controller.updateProfile.bind(controller));
router.put('/password', requireAuth, validateDto(updatePasswordDto), controller.updatePassword.bind(controller));
router.post('/confirm-password', requireAuth, validateDto(passwordConfirmDto), controller.confirmPassword.bind(controller));

router.post('/two-factor/enable', requireAuth, controller.enableTwoFactor.bind(controller));
router.post('/two-factor/confirm', requireAuth, validateDto(confirmTwoFactorDto), controller.confirmTwoFactor.bind(controller));
router.delete('/two-factor', requireAuth, controller.disableTwoFactor.bind(controller));
router.get('/two-factor/recovery-codes', requireAuth, controller.recoveryCodes.bind(controller));
router.post('/two-factor/recovery-codes', requireAuth, controller.regenerateRecoveryCodes.bind(controller));

router.get('/sessions', requireAuth, controller.sessions.bind(controller));
router.post('/sessions/logout-others', requireAuth, validateDto(passwordConfirmDto), controller.logoutOtherSessions.bind(controller));
router.delete('/account', requireAuth, validateDto(passwordConfirmDto), controller.deleteAccount.bind(controller));

export default router;
