import { Router } from 'express';
import { NetworksController } from './networks.controller';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import { createNetworkDto, updateNetworkDto, createEquipoDto } from './networks.dto';

const router = Router();
const controller = new NetworksController();

router.use(requireAuth);

router.get('/', requirePermission('admin.networks.index'), controller.list.bind(controller));
router.get('/meta', controller.meta.bind(controller));
router.get('/lookup-client/:document', controller.lookupClient.bind(controller));
router.get('/export-excel', requirePermission('admin.networks.index'), controller.exportExcel.bind(controller));
router.get('/export-pdf', requirePermission('admin.networks.index'), controller.exportPdf.bind(controller));
router.post('/', requirePermission('admin.networks.create'), validateDto(createNetworkDto), controller.create.bind(controller));
router.get('/:id', requirePermission('admin.networks.show'), controller.show.bind(controller));
router.put('/:id', requirePermission('admin.networks.edit'), validateDto(updateNetworkDto), controller.update.bind(controller));
router.put('/:id/suspender', requirePermission('admin.networks.edit'), controller.suspender.bind(controller));
router.put('/:id/reconectar', requirePermission('admin.networks.edit'), controller.reconectar.bind(controller));
router.delete('/:id', requirePermission('admin.networks.delete'), controller.remove.bind(controller));

router.post('/:id/equipos', requirePermission('admin.equipos.create'), validateDto(createEquipoDto), controller.addEquipo.bind(controller));
router.put('/equipos/:equipoId', requirePermission('admin.equipos.edit'), validateDto(createEquipoDto), controller.updateEquipo.bind(controller));
router.delete('/equipos/:equipoId', requirePermission('admin.equipos.delete'), controller.deleteEquipo.bind(controller));

export default router;
