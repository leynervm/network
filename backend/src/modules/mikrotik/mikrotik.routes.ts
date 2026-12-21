import { Router, Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../../config/data-source';
import { Network } from '../../database/entities/Network';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { AppError } from '../../middlewares/errorHandler';
import { MikrotikService } from './mikrotik.service';

const router = Router();
const mikrotik = new MikrotikService();

router.use(requireAuth);

router.get('/status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await mikrotik.testConnection());
  } catch (err) {
    next(err);
  }
});

router.get('/profiles', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const profiles = await mikrotik.getProfiles();
    res.json({ data: profiles });
  } catch (err) {
    next(err);
  }
});

router.get('/active', requirePermission('admin.networks.index'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const active = await mikrotik.getActiveConnections();
    res.json({ data: active });
  } catch (err) {
    next(err);
  }
});

router.post('/networks/:id/alta', requirePermission('admin.networks.edit'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const network = await AppDataSource.getRepository(Network).findOne({
      where: { id: Number(req.params.id) },
      relations: ['client'],
    });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    const result = await mikrotik.provisionPppoe(network, true);
    res.json({ ...result, message: 'Cliente dado de alta en MikroTik PPPoE' });
  } catch (err) {
    next(err);
  }
});

router.post('/networks/:id/suspender', requirePermission('admin.networks.edit'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const network = await AppDataSource.getRepository(Network).findOne({
      where: { id: Number(req.params.id) },
    });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    network.status = Network.SUSPENDIDO;
    await AppDataSource.getRepository(Network).save(network);
    const result = await mikrotik.suspendPppoe(network, true);
    res.json({ ...result, message: 'Línea PPPoE suspendida y desconectada en MikroTik' });
  } catch (err) {
    next(err);
  }
});

router.post('/networks/:id/reconectar', requirePermission('admin.networks.edit'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const network = await AppDataSource.getRepository(Network).findOne({
      where: { id: Number(req.params.id) },
      relations: ['client'],
    });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    network.status = Network.ACTIVO;
    await AppDataSource.getRepository(Network).save(network);
    const result = await mikrotik.reconnectPppoe(network, true);
    res.json({ ...result, message: 'Línea PPPoE reconectada en MikroTik' });
  } catch (err) {
    next(err);
  }
});

router.post('/networks/:id/cortar', requirePermission('admin.networks.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const network = await AppDataSource.getRepository(Network).findOne({
      where: { id: Number(req.params.id) },
    });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    network.status = Network.SUSPENDIDO;
    await AppDataSource.getRepository(Network).save(network);
    const result = await mikrotik.cutPppoe(network, true);
    res.json({ ...result, message: 'Línea PPPoE cortada y eliminada de MikroTik' });
  } catch (err) {
    next(err);
  }
});

export default router;
