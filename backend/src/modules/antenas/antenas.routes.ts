import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Not } from 'typeorm';
import { AppDataSource } from '../../config/data-source';
import { Antena } from '../../database/entities/Antena';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import { AppError, ValidationError } from '../../middlewares/errorHandler';

const router = Router();
router.use(requireAuth);

const antenaDto = z.object({
  name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
  direccion: z.string().trim().nullable().optional(),
});

router.get('/', requirePermission('admin.antenas.index'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.per_page || 15);
    const repo = AppDataSource.getRepository(Antena);
    const [data, total] = await repo.findAndCount({
      order: { id: 'ASC' },
      skip: (page - 1) * perPage,
      take: perPage,
    });
    res.json({ data, total, current_page: page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) });
  } catch (err) {
    next(err);
  }
});

router.get('/all', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AppDataSource.getRepository(Antena).find({ order: { name: 'ASC' } });
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

router.post('/', requirePermission('admin.antenas.create'), validateDto(antenaDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const repo = AppDataSource.getRepository(Antena);
    const exists = await repo.findOne({ where: { name: req.body.name } });
    if (exists) throw new ValidationError({ name: ['La antena ya está registrada.'] });
    const antena = await repo.save(repo.create({ name: req.body.name, direccion: req.body.direccion || null }));
    res.status(201).json({ data: antena, message: 'Antena registrada correctamente' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requirePermission('admin.antenas.edit'), validateDto(antenaDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(Antena);
    const antena = await repo.findOne({ where: { id } });
    if (!antena) throw new AppError('Antena no encontrada.', 404);
    const dup = await repo.findOne({ where: { name: req.body.name, id: Not(id) } });
    if (dup) throw new ValidationError({ name: ['El nombre ya está en uso.'] });
    antena.name = req.body.name;
    antena.direccion = req.body.direccion ?? null;
    await repo.save(antena);
    res.json({ data: antena, message: 'Antena actualizada correctamente' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requirePermission('admin.antenas.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(Antena);
    const antena = await repo.findOne({ where: { id } });
    if (!antena) throw new AppError('Antena no encontrada.', 404);
    await repo.delete({ id });
    res.json({ message: 'Antena eliminada correctamente' });
  } catch (err) {
    next(err);
  }
});

export default router;
