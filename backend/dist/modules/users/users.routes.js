"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const typeorm_1 = require("typeorm");
const data_source_1 = require("../../config/data-source");
const User_1 = require("../../database/entities/User");
const Role_1 = require("../../database/entities/Role");
const Permission_1 = require("../../database/entities/Permission");
const auth_1 = require("../../middlewares/auth");
const validateDto_1 = require("../../middlewares/validateDto");
const errorHandler_1 = require("../../middlewares/errorHandler");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const createUserDto = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, 'El nombre es requerido.').max(255),
    email: zod_1.z.string().email('Correo inválido.').max(255),
    password: zod_1.z.string().min(8, 'Mínimo 8 caracteres.'),
    password_confirmation: zod_1.z.string().min(8),
    roles: zod_1.z.array(zod_1.z.coerce.number().int()).optional().default([]),
}).refine((d) => d.password === d.password_confirmation, {
    message: 'Las contraseñas no coinciden.',
    path: ['password_confirmation'],
});
const updateUserDto = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, 'El nombre es requerido.').max(255),
    email: zod_1.z.string().email('Correo inválido.').max(255),
    password: zod_1.z.string().min(8, 'Mínimo 8 caracteres.').optional().or(zod_1.z.literal('')),
    password_confirmation: zod_1.z.string().optional().or(zod_1.z.literal('')),
    roles: zod_1.z.array(zod_1.z.coerce.number().int()).optional().default([]),
}).refine((d) => !d.password || d.password === d.password_confirmation, {
    message: 'Las contraseñas no coinciden.',
    path: ['password_confirmation'],
});
const roleDto = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, 'El nombre del rol es requerido.').max(255),
    permissions: zod_1.z.array(zod_1.z.coerce.number().int()).optional().default([]),
});
// USERS
router.get('/users', (0, auth_1.requirePermission)('admin.users.index'), async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const perPage = Number(req.query.per_page || 15);
        const search = String(req.query.search || '').trim();
        const roleFilter = String(req.query.roleFilter || '').trim();
        const qb = data_source_1.AppDataSource.getRepository(User_1.User)
            .createQueryBuilder('u')
            .leftJoinAndSelect('u.roles', 'roles')
            .orderBy('u.id', 'ASC');
        if (search) {
            qb.andWhere('(LOWER(u.name) LIKE LOWER(:s) OR LOWER(u.email) LIKE LOWER(:s))', { s: `%${search}%` });
        }
        if (roleFilter) {
            qb.andWhere('roles.name = :roleName', { roleName: roleFilter });
        }
        const [data, total] = await qb.skip((page - 1) * perPage).take(perPage).getManyAndCount();
        const safeData = data.map(({ password: _p, two_factor_secret: _s, two_factor_recovery_codes: _r, ...rest }) => rest);
        res.json({ data: safeData, total, current_page: page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/users', (0, auth_1.requirePermission)('admin.users.create'), (0, validateDto_1.validateDto)(createUserDto), async (req, res, next) => {
    try {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
        const email = req.body.email.toLowerCase().trim();
        if (await userRepo.findOne({ where: { email } })) {
            throw new errorHandler_1.ValidationError({ email: ['El correo electrónico ya está registrado.'] });
        }
        let roles = req.body.roles.length
            ? await roleRepo.find({ where: req.body.roles.map((id) => ({ id })) })
            : [];
        if (email !== 'admin@gmail.com') {
            roles = roles.filter((r) => r.name !== 'admin');
        }
        const user = userRepo.create({
            name: req.body.name,
            email,
            password: await bcryptjs_1.default.hash(req.body.password, 10),
            is_admin: email === 'admin@gmail.com' ? User_1.User.IS_ADMIN : User_1.User.NOT_ADMIN,
            roles,
        });
        await userRepo.save(user);
        res.status(201).json({ message: 'Usuario creado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.put('/users/:id', (0, auth_1.requirePermission)('admin.users.edit'), (0, validateDto_1.validateDto)(updateUserDto), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
        const user = await userRepo.findOne({ where: { id }, relations: ['roles'] });
        if (!user)
            throw new errorHandler_1.AppError('Usuario no encontrado.', 404);
        const email = req.body.email.toLowerCase().trim();
        if (await userRepo.findOne({ where: { email, id: (0, typeorm_1.Not)(id) } })) {
            throw new errorHandler_1.ValidationError({ email: ['El correo electrónico ya está en uso.'] });
        }
        let roles = req.body.roles.length
            ? await roleRepo.find({ where: req.body.roles.map((rid) => ({ id: rid })) })
            : [];
        if (user.email !== 'admin@gmail.com') {
            roles = roles.filter((r) => r.name !== 'admin');
        }
        else {
            const adminRole = await roleRepo.findOne({ where: { name: 'admin' } });
            if (adminRole && !roles.some((r) => r.name === 'admin')) {
                roles.push(adminRole);
            }
        }
        user.name = req.body.name;
        user.email = email;
        if (req.body.password) {
            user.password = await bcryptjs_1.default.hash(req.body.password, 10);
        }
        user.roles = roles;
        await userRepo.save(user);
        res.json({ message: 'Usuario actualizado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/users/:id', (0, auth_1.requirePermission)('admin.users.delete'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({ where: { id }, relations: ['roles'] });
        if (!user)
            throw new errorHandler_1.AppError('Usuario no encontrado.', 404);
        if (user.email === 'admin@gmail.com' || user.roles.some((r) => r.name === 'admin')) {
            throw new errorHandler_1.AppError('El usuario administrador principal (admin@gmail.com) está protegido por el sistema y no puede ser eliminado.', 403);
        }
        await userRepo.delete({ id });
        res.json({ message: 'Usuario eliminado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
// ROLES
router.get('/roles', (0, auth_1.requirePermission)('admin.roles.index'), async (req, res, next) => {
    try {
        const search = String(req.query.search || '').trim();
        const qb = data_source_1.AppDataSource.getRepository(Role_1.Role)
            .createQueryBuilder('r')
            .leftJoinAndSelect('r.permissions', 'permissions')
            .orderBy('r.id', 'ASC');
        if (search) {
            qb.where('LOWER(r.name) LIKE LOWER(:s)', { s: `%${search}%` });
        }
        const roles = await qb.getMany();
        res.json({ data: roles });
    }
    catch (err) {
        next(err);
    }
});
router.post('/roles', (0, auth_1.requirePermission)('admin.roles.create'), (0, validateDto_1.validateDto)(roleDto), async (req, res, next) => {
    try {
        const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
        const permRepo = data_source_1.AppDataSource.getRepository(Permission_1.Permission);
        if (await roleRepo.findOne({ where: { name: req.body.name } })) {
            throw new errorHandler_1.ValidationError({ name: ['El rol ya existe.'] });
        }
        const permissions = req.body.permissions.length
            ? await permRepo.find({ where: req.body.permissions.map((id) => ({ id })) })
            : [];
        const role = await roleRepo.save(roleRepo.create({ name: req.body.name, guard_name: 'web', permissions }));
        res.status(201).json({ data: role, message: 'Rol creado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.put('/roles/:id', (0, auth_1.requirePermission)('admin.roles.edit'), (0, validateDto_1.validateDto)(roleDto), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
        const permRepo = data_source_1.AppDataSource.getRepository(Permission_1.Permission);
        const role = await roleRepo.findOne({ where: { id }, relations: ['permissions'] });
        if (!role)
            throw new errorHandler_1.AppError('Rol no encontrado.', 404);
        if (await roleRepo.findOne({ where: { name: req.body.name, id: (0, typeorm_1.Not)(id) } })) {
            throw new errorHandler_1.ValidationError({ name: ['El nombre del rol ya está en uso.'] });
        }
        const permissions = req.body.permissions.length
            ? await permRepo.find({ where: req.body.permissions.map((pid) => ({ id: pid })) })
            : [];
        role.name = req.body.name;
        role.permissions = permissions;
        await roleRepo.save(role);
        res.json({ data: role, message: 'Rol actualizado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/roles/:id', (0, auth_1.requirePermission)('admin.roles.delete'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
        const role = await roleRepo.findOne({ where: { id } });
        if (!role)
            throw new errorHandler_1.AppError('Rol no encontrado.', 404);
        if (role.name === 'admin') {
            throw new errorHandler_1.AppError('El rol admin está protegido.', 403);
        }
        await roleRepo.delete({ id });
        res.json({ message: 'Rol eliminado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
// PERMISSIONS
router.get('/permissions', (0, auth_1.requirePermission)('admin.roles.index'), async (_req, res, next) => {
    try {
        const permissions = await data_source_1.AppDataSource.getRepository(Permission_1.Permission).find({
            order: { table_name: 'ASC', name: 'ASC' },
        });
        res.json({ data: permissions });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
