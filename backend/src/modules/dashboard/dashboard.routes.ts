import { Router, Request, Response, NextFunction } from 'express';
import dayjs from 'dayjs';
import { AppDataSource } from '../../config/data-source';
import { Network } from '../../database/entities/Network';
import { Client } from '../../database/entities/Client';
import { Recibo } from '../../database/entities/Recibo';
import { Payment } from '../../database/entities/Payment';
import { Olt } from '../../database/entities/Olt';
import { requireAuth } from '../../middlewares/auth';

const router = Router();
router.use(requireAuth);

router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const currentMonth = dayjs().format('YYYY-MM');

    const [totalClients, activeNetworks, suspendedNetworks, totalOlts, totalRecibos] = await Promise.all([
      AppDataSource.getRepository(Client).count(),
      AppDataSource.getRepository(Network).count({ where: { status: Network.ACTIVO } }),
      AppDataSource.getRepository(Network).count({ where: { status: Network.SUSPENDIDO } }),
      AppDataSource.getRepository(Olt).count(),
      AppDataSource.getRepository(Recibo).count({ where: { month: currentMonth } }),
    ]);

    const monthlyPayments = await AppDataSource.getRepository(Payment)
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.amount), 0)', 'total')
      .where('p.month = :month', { month: currentMonth })
      .getRawOne<{ total: string }>();

    res.json({
      total_clients: totalClients,
      active_networks: activeNetworks,
      suspended_networks: suspendedNetworks,
      total_olts: totalOlts,
      monthly_recibos: totalRecibos,
      monthly_income: Number(monthlyPayments?.total || 0).toFixed(2),
      current_month: currentMonth,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
