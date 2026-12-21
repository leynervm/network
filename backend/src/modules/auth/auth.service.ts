import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { Not } from 'typeorm';
import { AppDataSource } from '../../config/data-source';
import { env } from '../../config/env';
import { User } from '../../database/entities/User';
import { Session } from '../../database/entities/Session';
import { PasswordReset } from '../../database/entities/PasswordReset';
import { ValidationError, AppError } from '../../middlewares/errorHandler';
import { AuthenticatedUser } from '../../middlewares/auth';
import { getSystemAccessState } from '../shared/systemAccess.service';

function normalizePhpBcrypt(hash: string): string {
  return hash.startsWith('$2y$') ? '$2a$' + hash.slice(4) : hash;
}

export class AuthService {
  private userRepo = AppDataSource.getRepository(User);
  private sessionRepo = AppDataSource.getRepository(Session);
  private resetRepo = AppDataSource.getRepository(PasswordReset);

  private async checkSystemAccess(): Promise<void> {
    const state = await getSystemAccessState();
    if (!state.hasAccess) {
      throw new ValidationError({
        acceso: [state.message],
      });
    }
  }

  private async createSessionAndToken(
    user: User,
    ipAddress: string,
    userAgent: string,
    remember: boolean
  ): Promise<{ token: string; sessionId: string }> {
    const sessionId = crypto.randomBytes(32).toString('hex');
    const session = this.sessionRepo.create({
      id: sessionId,
      user_id: Number(user.id),
      ip_address: ipAddress,
      user_agent: userAgent,
      payload: JSON.stringify({ email: user.email }),
      last_activity: Math.floor(Date.now() / 1000),
    });
    await this.sessionRepo.save(session);

    const token = jwt.sign(
      { userId: Number(user.id), sessionId },
      env.jwt.secret,
      { expiresIn: remember ? '30d' : (env.jwt.expiresIn as jwt.SignOptions['expiresIn']) }
    );

    return { token, sessionId };
  }

  public formatAuthUser(user: User): AuthenticatedUser {
    const roleNames = (user.roles || []).map((r) => r.name);
    const permSet = new Set<string>();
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

  async login(email: string, password: string, remember: boolean, ip: string, ua: string) {
    await this.checkSystemAccess();

    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.userRepo.findOne({
      where: { email: normalizedEmail },
      relations: ['roles', 'roles.permissions', 'permissions'],
    });

    if (!user || !(await bcrypt.compare(password, normalizePhpBcrypt(user.password)))) {
      throw new ValidationError({
        email: ['Estas credenciales no coinciden con nuestros registros.'],
      });
    }

    if (user.two_factor_secret && user.two_factor_confirmed_at) {
      const challengeToken = jwt.sign(
        { userId: Number(user.id), purpose: '2fa', remember },
        env.jwt.secret,
        { expiresIn: '10m' }
      );
      return { two_factor: true, challenge_token: challengeToken };
    }

    const { token } = await this.createSessionAndToken(user, ip, ua, remember);
    return {
      two_factor: false,
      token,
      user: this.formatAuthUser(user),
    };
  }

  async verifyTwoFactorChallenge(
    challengeToken: string,
    code: string | undefined,
    recoveryCode: string | undefined,
    ip: string,
    ua: string
  ) {
    let payload: { userId: number; purpose: string; remember?: boolean };
    try {
      payload = jwt.verify(challengeToken, env.jwt.secret) as typeof payload;
      if (payload.purpose !== '2fa') throw new Error('Invalid purpose');
    } catch {
      throw new ValidationError({
        code: ['El desafío de autenticación ha expirado. Inicia sesión nuevamente.'],
      });
    }

    const user = await this.userRepo.findOne({
      where: { id: payload.userId },
      relations: ['roles', 'roles.permissions', 'permissions'],
    });

    if (!user || !user.two_factor_secret) {
      throw new ValidationError({ code: ['Usuario no válido para 2FA.'] });
    }

    let valid = false;
    if (code && code.trim()) {
      valid = authenticator.verify({ token: code.trim(), secret: user.two_factor_secret });
    } else if (recoveryCode && recoveryCode.trim()) {
      const codes: string[] = user.two_factor_recovery_codes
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
      throw new ValidationError({
        code: ['El código de autenticación proporcionado no es válido.'],
      });
    }

    const { token } = await this.createSessionAndToken(user, ip, ua, Boolean(payload.remember));
    return { token, user: this.formatAuthUser(user) };
  }

  async logout(sessionId?: string) {
    if (sessionId) {
      await this.sessionRepo.delete({ id: sessionId });
    }
  }

  async forgotPassword(email: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.userRepo.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      throw new ValidationError({
        email: ['No podemos encontrar un usuario con esa dirección de correo electrónico.'],
      });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await this.resetRepo.delete({ email: normalizedEmail });
    await this.resetRepo.save(
      this.resetRepo.create({
        email: normalizedEmail,
        token,
        created_at: new Date(),
      })
    );

    return {
      status: 'Hemos enviado un enlace para restablecer tu contraseña.',
      reset_token: env.nodeEnv === 'development' ? token : undefined,
    };
  }

  async resetPassword(token: string, email: string, password: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const resetRecord = await this.resetRepo.findOne({
      where: { email: normalizedEmail, token },
    });

    if (!resetRecord) {
      throw new ValidationError({
        email: ['Este token de restablecimiento de contraseña no es válido.'],
      });
    }

    const user = await this.userRepo.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      throw new ValidationError({
        email: ['No podemos encontrar un usuario con esa dirección de correo electrónico.'],
      });
    }

    user.password = await bcrypt.hash(password, 10);
    await this.userRepo.save(user);
    await this.resetRepo.delete({ email: normalizedEmail });

    return { status: 'Tu contraseña ha sido restablecida.' };
  }

  async updateProfile(userId: number, name: string, email: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await this.userRepo.findOne({
      where: { email: normalizedEmail, id: Not(userId) },
    });
    if (existing) {
      throw new ValidationError({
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

  async updatePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    const matches = await bcrypt.compare(currentPassword, normalizePhpBcrypt(user.password));
    if (!matches) {
      throw new ValidationError({
        current_password: ['La contraseña proporcionada no coincide con tu contraseña actual.'],
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await this.userRepo.save(user);
  }

  async confirmPassword(userId: number, password: string) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    const matches = await bcrypt.compare(password, normalizePhpBcrypt(user.password));
    if (!matches) {
      throw new ValidationError({
        password: ['Esta contraseña no coincide con nuestros registros.'],
      });
    }
    return true;
  }

  async enableTwoFactor(userId: number) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    const secret = authenticator.generateSecret();
    const recoveryCodes = Array.from({ length: 8 }, () =>
      `${crypto.randomBytes(5).toString('hex')}-${crypto.randomBytes(5).toString('hex')}`
    );

    user.two_factor_secret = secret;
    user.two_factor_recovery_codes = JSON.stringify(recoveryCodes);
    user.two_factor_confirmed_at = null;
    await this.userRepo.save(user);

    const otpauthUrl = authenticator.keyuri(user.email, env.appName, secret);
    const qrSvg = await QRCode.toString(otpauthUrl, { type: 'svg' });

    return {
      secret,
      qr_svg: qrSvg,
      recovery_codes: recoveryCodes,
    };
  }

  async confirmTwoFactor(userId: number, code: string) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    if (!user.two_factor_secret) {
      throw new AppError('2FA no ha sido habilitado.', 400);
    }

    const valid = authenticator.verify({ token: code.trim(), secret: user.two_factor_secret });
    if (!valid) {
      throw new ValidationError({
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

  async disableTwoFactor(userId: number) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    user.two_factor_secret = null;
    user.two_factor_recovery_codes = null;
    user.two_factor_confirmed_at = null;
    await this.userRepo.save(user);
  }

  async getRecoveryCodes(userId: number) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    return user.two_factor_recovery_codes ? JSON.parse(user.two_factor_recovery_codes) : [];
  }

  async regenerateRecoveryCodes(userId: number) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    const recoveryCodes = Array.from({ length: 8 }, () =>
      `${crypto.randomBytes(5).toString('hex')}-${crypto.randomBytes(5).toString('hex')}`
    );
    user.two_factor_recovery_codes = JSON.stringify(recoveryCodes);
    await this.userRepo.save(user);
    return recoveryCodes;
  }

  async getBrowserSessions(userId: number, currentSessionId?: string) {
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

  async logoutOtherBrowserSessions(userId: number, password: string, currentSessionId?: string) {
    await this.confirmPassword(userId, password);
    if (currentSessionId) {
      await this.sessionRepo.delete({ user_id: userId, id: Not(currentSessionId) });
    } else {
      await this.sessionRepo.delete({ user_id: userId });
    }
  }

  async deleteAccount(userId: number, password: string) {
    await this.confirmPassword(userId, password);
    const user = await this.userRepo.findOneOrFail({
      where: { id: userId },
      relations: ['roles'],
    });
    if (user.email === 'admin@gmail.com' || user.roles.some((r) => r.name === 'admin')) {
      throw new AppError(
        'El usuario administrador principal (admin@gmail.com) está protegido por el sistema y no puede ser eliminado.',
        403
      );
    }
    await this.sessionRepo.delete({ user_id: userId });
    await this.userRepo.delete({ id: userId });
  }
}
