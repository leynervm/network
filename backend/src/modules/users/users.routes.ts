import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Not } from 'typeorm';
import { AppDataSource } from '../../config/data-source';
import { User } from '../../database/entities/User';
import { Role } from '../../database/entities/Role';
import { Permission } from '../../database/entities/Permission';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import { AppError, ValidationError } from '../../middlewares/errorHandler';

const router = Router();
router.use(requireAuth);

const createUserDto = z.object({
  name: z.string().trim().min(2, 'El nombre es requerido.').max(255),
  email: z.string().email('Correo inválido.').max(255),
  password: z.string().min(8, 'Mínimo 8 caracteres.'),
  password_confirmation: z.string().min(8),
  roles: z.array(z.coerce.number().int()).optional().default([]),
}).refine((d) => d.password === d.password_confirmation, {
  message: 'Las contraseñas no coinciden.',
  path: ['password_confirmation'],
});

const updateUserDto = z.object({
  name: z.string().trim().min(2, 'El nombre es requerido.').max(255),
  email: z.string().email('Correo inválido.').max(255),
  password: z.string().min(8, 'Mínimo 8 caracteres.').optional().or(z.literal('')),
  password_confirmation: z.string().optional().or(z.literal('')),
  roles: z.array(z.coerce.number().int()).optional().default([]),
}).refine((d) => !d.password || d.password === d.password_confirmation, {
  message: 'Las contraseñas no coinciden.',
  path: ['password_confirmation'],
});

const roleDto = z.object({
  name: z.string().trim().min(2, 'El nombre del rol es requerido.').max(255),
  permissions: z.array(z.coerce.number().int()).optional().default([]),
});

// USERS
router.get('/users', requirePermission('admin.users.index'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.per_page || 15);
    const search = String(req.query.search || '').trim();
    const roleFilter = String(req.query.roleFilter || '').trim();

    const qb = AppDataSource.getRepository(User)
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
  } catch (err) {
    next(err);
  }
});

router.post('/users', requirePermission('admin.users.create'), validateDto(createUserDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userRepo = AppDataSource.getRepository(User);
    const roleRepo = AppDataSource.getRepository(Role);
    const email = req.body.email.toLowerCase().trim();

    if (await userRepo.findOne({ where: { email } })) {
      throw new ValidationError({ email: ['El correo electrónico ya está registrado.'] });
    }

    let roles = req.body.roles.length
      ? await roleRepo.find({ where: req.body.roles.map((id: number) => ({ id })) })
      : [];
    if (email !== 'admin@gmail.com') {
      roles = roles.filter((r) => r.name !== 'admin');
    }

    const user = userRepo.create({
      name: req.body.name,
      email,
      password: await bcrypt.hash(req.body.password, 10),
      is_admin: email === 'admin@gmail.com' ? User.IS_ADMIN : User.NOT_ADMIN,
      roles,
    });
    await userRepo.save(user);
    res.status(201).json({ message: 'Usuario creado correctamente' });
  } catch (err) {
    next(err);
  }
});

router.put('/users/:id', requirePermission('admin.users.edit'), validateDto(updateUserDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const userRepo = AppDataSource.getRepository(User);
    const roleRepo = AppDataSource.getRepository(Role);

    const user = await userRepo.findOne({ where: { id }, relations: ['roles'] });
    if (!user) throw new AppError('Usuario no encontrado.', 404);

    const email = req.body.email.toLowerCase().trim();
    if (await userRepo.findOne({ where: { email, id: Not(id) } })) {
      throw new ValidationError({ email: ['El correo electrónico ya está en uso.'] });
    }

    let roles = req.body.roles.length
      ? await roleRepo.find({ where: req.body.roles.map((rid: number) => ({ id: rid })) })
      : [];
    if (user.email !== 'admin@gmail.com') {
      roles = roles.filter((r) => r.name !== 'admin');
    } else {
      const adminRole = await roleRepo.findOne({ where: { name: 'admin' } });
      if (adminRole && !roles.some((r) => r.name === 'admin')) {
        roles.push(adminRole);
      }
    }

    user.name = req.body.name;
    user.email = email;
    if (req.body.password) {
      user.password = await bcrypt.hash(req.body.password, 10);
    }
    user.roles = roles;
    await userRepo.save(user);
    res.json({ message: 'Usuario actualizado correctamente' });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', requirePermission('admin.users.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id }, relations: ['roles'] });
    if (!user) throw new AppError('Usuario no encontrado.', 404);
    if (user.email === 'admin@gmail.com' || user.roles.some((r) => r.name === 'admin')) {
      throw new AppError(
        'El usuario administrador principal (admin@gmail.com) está protegido por el sistema y no puede ser eliminado.',
        403
      );
    }
    await userRepo.delete({ id });
    res.json({ message: 'Usuario eliminado correctamente' });
  } catch (err) {
    next(err);
  }
});

// ROLES
router.get('/roles', requirePermission('admin.roles.index'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = String(req.query.search || '').trim();
    const qb = AppDataSource.getRepository(Role)
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.permissions', 'permissions')
      .orderBy('r.id', 'ASC');

    if (search) {
      qb.where('LOWER(r.name) LIKE LOWER(:s)', { s: `%${search}%` });
    }
    const roles = await qb.getMany();
    res.json({ data: roles });
  } catch (err) {
    next(err);
  }
});

router.post('/roles', requirePermission('admin.roles.create'), validateDto(roleDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roleRepo = AppDataSource.getRepository(Role);
    const permRepo = AppDataSource.getRepository(Permission);
    if (await roleRepo.findOne({ where: { name: req.body.name } })) {
      throw new ValidationError({ name: ['El rol ya existe.'] });
    }
    const permissions = req.body.permissions.length
      ? await permRepo.find({ where: req.body.permissions.map((id: number) => ({ id })) })
      : [];
    const role = await roleRepo.save(roleRepo.create({ name: req.body.name, guard_name: 'web', permissions }));
    res.status(201).json({ data: role, message: 'Rol creado correctamente' });
  } catch (err) {
    next(err);
  }
});

router.put('/roles/:id', requirePermission('admin.roles.edit'), validateDto(roleDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const roleRepo = AppDataSource.getRepository(Role);
    const permRepo = AppDataSource.getRepository(Permission);
    const role = await roleRepo.findOne({ where: { id }, relations: ['permissions'] });
    if (!role) throw new AppError('Rol no encontrado.', 404);
    if (await roleRepo.findOne({ where: { name: req.body.name, id: Not(id) } })) {
      throw new ValidationError({ name: ['El nombre del rol ya está en uso.'] });
    }
    const permissions = req.body.permissions.length
      ? await permRepo.find({ where: req.body.permissions.map((pid: number) => ({ id: pid })) })
      : [];
    role.name = req.body.name;
    role.permissions = permissions;
    await roleRepo.save(role);
    res.json({ data: role, message: 'Rol actualizado correctamente' });
  } catch (err) {
    next(err);
  }
});

router.delete('/roles/:id', requirePermission('admin.roles.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const roleRepo = AppDataSource.getRepository(Role);
    const role = await roleRepo.findOne({ where: { id } });
    if (!role) throw new AppError('Rol no encontrado.', 404);
    if (role.name === 'admin') {
      throw new AppError('El rol admin está protegido.', 403);
    }
    await roleRepo.delete({ id });
    res.json({ message: 'Rol eliminado correctamente' });
  } catch (err) {
    next(err);
  }
});

// PERMISSIONS
router.get('/permissions', requirePermission('admin.roles.index'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const permissions = await AppDataSource.getRepository(Permission).find({
      order: { table_name: 'ASC', name: 'ASC' },
    });
    res.json({ data: permissions });
  } catch (err) {
    next(err);
  }
});

export default router;
