import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Not } from 'typeorm';
import { AppDataSource } from '../../config/data-source';
import { Marca } from '../../database/entities/Marca';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import { AppError, ValidationError } from '../../middlewares/errorHandler';

const router = Router();
router.use(requireAuth);

const marcaDto = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(255),
});

router.get('/', requirePermission('admin.marcas.index'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.per_page || 15);
    const repo = AppDataSource.getRepository(Marca);
    const [data, total] = await repo.findAndCount({
      order: { name: 'ASC' },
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
    const data = await AppDataSource.getRepository(Marca).find({ order: { name: 'ASC' } });
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

router.post('/', requirePermission('admin.marcas.create'), validateDto(marcaDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const name = req.body.name.toUpperCase();
    const repo = AppDataSource.getRepository(Marca);
    const exists = await repo.findOne({ where: { name } });
    if (exists) throw new ValidationError({ name: ['La marca ya está registrada.'] });
    const marca = await repo.save(repo.create({ name }));
    res.status(201).json({ data: marca, message: 'Marca registrada correctamente' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requirePermission('admin.marcas.edit'), validateDto(marcaDto), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const name = req.body.name.toUpperCase();
    const repo = AppDataSource.getRepository(Marca);
    const marca = await repo.findOne({ where: { id } });
    if (!marca) throw new AppError('Marca no encontrada.', 404);
    const dup = await repo.findOne({ where: { name, id: Not(id) } });
    if (dup) throw new ValidationError({ name: ['La marca ya está registrada.'] });
    marca.name = name;
    await repo.save(marca);
    res.json({ data: marca, message: 'Marca actualizada correctamente' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requirePermission('admin.marcas.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(Marca);
    const marca = await repo.findOne({ where: { id } });
    if (!marca) throw new AppError('Marca no encontrada.', 404);
    await repo.delete({ id });
    res.json({ message: 'Marca eliminada correctamente' });
  } catch (err) {
    next(err);
  }
});

export default router;
