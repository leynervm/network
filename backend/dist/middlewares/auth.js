"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractToken = extractToken;
exports.requireAuth = requireAuth;
exports.requirePermission = requirePermission;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const data_source_1 = require("../config/data-source");
const User_1 = require("../database/entities/User");
const Session_1 = require("../database/entities/Session");
const errorHandler_1 = require("./errorHandler");
function extractToken(req) {
    const cookieToken = req.cookies?.[env_1.env.jwt.cookieName];
    if (cookieToken)
        return cookieToken;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7);
    }
    return null;
}
async function requireAuth(req, _res, next) {
    try {
        const token = extractToken(req);
        if (!token) {
            throw new errorHandler_1.AppError('No autenticado.', 401);
        }
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwt.secret);
        const sessionRepo = data_source_1.AppDataSource.getRepository(Session_1.Session);
        const session = await sessionRepo.findOne({
            where: { id: decoded.sessionId, user_id: decoded.userId },
        });
        if (!session) {
            throw new errorHandler_1.AppError('Sesión expirada o cerrada.', 401);
        }
        // Update last_activity
        session.last_activity = Math.floor(Date.now() / 1000);
        await sessionRepo.save(session);
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({
            where: { id: decoded.userId },
            relations: ['roles', 'roles.permissions', 'permissions'],
        });
        if (!user) {
            throw new errorHandler_1.AppError('Usuario no encontrado.', 401);
        }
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
    }
    catch (err) {
        if (err instanceof errorHandler_1.AppError) {
            next(err);
            return;
        }
        next(new errorHandler_1.AppError('Token inválido o expirado.', 401));
    }
}
function requirePermission(permission) {
    return (req, _res, next) => {
        const user = req.authUser;
        if (!user) {
            next(new errorHandler_1.AppError('No autenticado.', 401));
            return;
        }
        const isSuperAdmin = user.is_admin === '1' ||
            user.email === 'admin@gmail.com' ||
            user.roles.includes('admin');
        if (isSuperAdmin || user.permissions.includes(permission)) {
            next();
            return;
        }
        next(new errorHandler_1.AppError('No tienes permiso para realizar esta acción.', 403));
    };
}
