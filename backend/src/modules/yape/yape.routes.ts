import { Router, Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../../config/data-source';
import { YapeNotification } from '../../database/entities/YapeNotification';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';

const router = Router();

// Public webhook endpoint (MacroDroid)
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    const repo = AppDataSource.getRepository(YapeNotification);
    const notification = await repo.save(
      repo.create({
        title: req.body?.title || 'Sin título',
        content: req.body?.content || '',
      })
    );
    res.status(200).json({
      status: 'success',
      message: 'Notificación guardada correctamente',
      data: notification,
    });
  } catch (err) {
    console.error('[YapeWebhook]', err);
    res.status(500).json({
      status: 'error',
      message: 'Ocurrió un error al procesar el webhook',
    });
  }
});

router.get('/', requireAuth, requirePermission('admin.yape.notifications'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.per_page || 15);
    const search = String(req.query.search || '').trim();

    const qb = AppDataSource.getRepository(YapeNotification)
      .createQueryBuilder('y')
      .orderBy('y.id', 'DESC');

    if (search) {
      qb.where('LOWER(y.title) LIKE LOWER(:s) OR LOWER(y.content) LIKE LOWER(:s)', { s: `%${search}%` });
    }

    const [data, total] = await qb.skip((page - 1) * perPage).take(perPage).getManyAndCount();
    res.json({ data, total, current_page: page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requirePermission('admin.yape.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(YapeNotification);
    const item = await repo.findOne({ where: { id } });
    if (!item) throw new AppError('Notificación no encontrada.', 404);
    await repo.delete({ id });
    res.json({ message: 'Notificación eliminada correctamente' });
  } catch (err) {
    next(err);
  }
});

export default router;
