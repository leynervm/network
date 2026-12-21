import { Router } from 'express';
import { RecibosController } from './recibos.controller';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import { createBulkReciboDto, createSingleReciboDto, payReciboDto } from './recibos.dto';

const router = Router();
const controller = new RecibosController();

router.use(requireAuth);

router.get('/', requirePermission('admin.recibos.index'), controller.list.bind(controller));
router.get('/meta', controller.meta.bind(controller));
router.get('/bulk-direcciones', requirePermission('admin.recibos.create'), controller.bulkDirecciones.bind(controller));
router.get('/export-excel', requirePermission('admin.recibos.index'), controller.exportExcel.bind(controller));
router.get('/export-pdf', requirePermission('admin.recibos.index'), controller.exportPdf.bind(controller));
router.post('/bulk', requirePermission('admin.recibos.create'), validateDto(createBulkReciboDto), controller.createBulk.bind(controller));
router.post('/', requirePermission('admin.recibos.create'), validateDto(createSingleReciboDto), controller.createSingle.bind(controller));
router.post('/:id/pay', requirePermission('admin.payments.create'), validateDto(payReciboDto), controller.pay.bind(controller));
router.delete('/:id/payment', requirePermission('admin.payments.delete'), controller.deletePayment.bind(controller));
router.delete('/:id', requirePermission('admin.recibos.delete'), controller.remove.bind(controller));
router.get('/:id/print', requirePermission('admin.recibos.print'), controller.print.bind(controller));

export default router;
