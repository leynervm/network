import { Router, Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../../config/data-source';
import { Client } from '../../database/entities/Client';
import { Formapay } from '../../database/entities/Formapay';
import { Network } from '../../database/entities/Network';
import { Recibo } from '../../database/entities/Recibo';
import { Payment } from '../../database/entities/Payment';
import { requireAuth, requirePermission } from '../../middlewares/auth';

const router = Router();
router.use(requireAuth, requirePermission('admin.reports.index'));

router.get('/networks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = req.query.client_id ? Number(req.query.client_id) : null;
    const status = req.query.status as string | undefined;
    const type = req.query.type as string | undefined;

    const qb = AppDataSource.getRepository(Network)
      .createQueryBuilder('n')
      .leftJoinAndSelect('n.client', 'client')
      .leftJoinAndSelect('n.ubigeo', 'ubigeo')
      .orderBy('n.date', 'DESC');

    if (clientId) qb.andWhere('n.client_id = :clientId', { clientId });
    if (status) qb.andWhere('n.status = :status', { status });
    if (type) qb.andWhere('n.type = :type', { type });

    const networks = await qb.getMany();
    const clients = await AppDataSource.getRepository(Client)
      .createQueryBuilder('c')
      .innerJoin('c.networks', 'n')
      .groupBy('c.id')
      .orderBy('c.name', 'ASC')
      .getMany();

    res.json({ data: networks, clients });
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const formapayId = req.query.formapay_id ? Number(req.query.formapay_id) : null;
    const month = req.query.month as string | undefined;

    const qb = AppDataSource.getRepository(Payment)
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.formapay', 'formapay')
      .orderBy('p.date', 'DESC');

    if (formapayId) qb.andWhere('p.formapay_id = :fpId', { fpId: formapayId });
    if (month) qb.andWhere('p.month = :month', { month });

    const payments = await qb.getMany();
    const formapays = await AppDataSource.getRepository(Formapay).find({ order: { id: 'ASC' } });
    const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);

    res.json({ data: payments, formapays, total_amount: totalAmount.toFixed(2) });
  } catch (err) {
    next(err);
  }
});

router.get('/recibos', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const month = req.query.month as string | undefined;
    const status = req.query.status as string | undefined;

    const qb = AppDataSource.getRepository(Recibo)
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.client', 'client')
      .leftJoinAndSelect('r.network', 'network')
      .orderBy('r.date', 'DESC');

    if (month) qb.andWhere('r.month = :month', { month });
    if (status === 'PAGADO') {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM payments p WHERE p.paymentable_type = :payType AND p.paymentable_id = r.id)`,
        { payType: 'App\\Models\\Recibo' }
      );
    } else if (status === 'PENDIENTE') {
      qb.andWhere(
        `NOT EXISTS (SELECT 1 FROM payments p WHERE p.paymentable_type = :payType AND p.paymentable_id = r.id)`,
        { payType: 'App\\Models\\Recibo' }
      );
    }

    const recibos = await qb.getMany();
    const totalAmount = recibos.reduce((sum, r) => sum + Number(r.total), 0);
    res.json({ data: recibos, total_amount: totalAmount.toFixed(2) });
  } catch (err) {
    next(err);
  }
});

export default router;
