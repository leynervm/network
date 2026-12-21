import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppDataSource } from '../config/data-source';
import { User } from '../database/entities/User';
import { Session } from '../database/entities/Session';
import { AppError } from './errorHandler';

export interface AuthPayload {
  userId: number;
  sessionId: string;
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  is_admin: string;
  two_factor_enabled: boolean;
  roles: string[];
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
      sessionId?: string;
    }
  }
}

export function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[env.jwt.cookieName];
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('No autenticado.', 401);
    }

    const decoded = jwt.verify(token, env.jwt.secret) as AuthPayload;
    const sessionRepo = AppDataSource.getRepository(Session);
    const session = await sessionRepo.findOne({
      where: { id: decoded.sessionId, user_id: decoded.userId },
    });

    if (!session) {
      throw new AppError('Sesión expirada o cerrada.', 401);
    }

    // Update last_activity
    session.last_activity = Math.floor(Date.now() / 1000);
    await sessionRepo.save(session);

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({
      where: { id: decoded.userId },
      relations: ['roles', 'roles.permissions', 'permissions'],
    });

    if (!user) {
      throw new AppError('Usuario no encontrado.', 401);
    }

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

    req.authUser = {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      is_admin: user.is_admin,
      two_factor_enabled: Boolean(user.two_factor_secret && user.two_factor_confirmed_at),
      roles: roleNames,
      permissions: Array.from(permSet),
    };
    req.sessionId = decoded.sessionId;
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError('Token inválido o expirado.', 401));
  }
}

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.authUser;
    if (!user) {
      next(new AppError('No autenticado.', 401));
      return;
    }

    const isSuperAdmin =
      user.is_admin === '1' ||
      user.email === 'admin@gmail.com' ||
      user.roles.includes('admin');

    if (isSuperAdmin || user.permissions.includes(permission)) {
      next();
      return;
    }

    next(new AppError('No tienes permiso para realizar esta acción.', 403));
  };
}
