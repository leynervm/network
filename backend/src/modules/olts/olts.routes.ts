import { Router } from 'express';
import { OltsController } from './olts.controller';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { validateDto } from '../../middlewares/validateDto';
import {
  createOltDto,
  updateOltDto,
  createSpliterDto,
  updateSpliterDto,
  createBoxnavDto,
  updateBoxnavDto,
  createPortboxnavDto,
  updatePortDetailsDto,
} from './olts.dto';

const router = Router();
const controller = new OltsController();

router.use(requireAuth);

router.get('/', requirePermission('admin.olts.index'), controller.list.bind(controller));
router.post('/', requirePermission('admin.olts.create'), validateDto(createOltDto), controller.create.bind(controller));
router.get('/:id', requirePermission('admin.olts.show'), controller.show.bind(controller));
router.put('/:id', requirePermission('admin.olts.edit'), validateDto(updateOltDto), controller.update.bind(controller));
router.delete('/:id', requirePermission('admin.olts.delete'), controller.remove.bind(controller));

router.post('/:oltId/spliters', requirePermission('admin.spliters.create'), validateDto(createSpliterDto), controller.createSpliter.bind(controller));
router.put('/spliters/:id', requirePermission('admin.spliters.edit'), validateDto(updateSpliterDto), controller.updateSpliter.bind(controller));
router.delete('/spliters/:id', requirePermission('admin.spliters.delete'), controller.deleteSpliter.bind(controller));

router.post('/spliters/:spliterId/boxnavs', requirePermission('admin.boxnavs.create'), validateDto(createBoxnavDto), controller.createBoxnav.bind(controller));
router.put('/boxnavs/:id', requirePermission('admin.boxnavs.edit'), validateDto(updateBoxnavDto), controller.updateBoxnav.bind(controller));
router.delete('/boxnavs/:id', requirePermission('admin.boxnavs.delete'), controller.deleteBoxnav.bind(controller));

router.post('/boxnavs/:boxnavId/ports', requirePermission('admin.portboxnavs.edit'), validateDto(createPortboxnavDto), controller.addPort.bind(controller));
router.delete('/ports/:id', requirePermission('admin.portboxnavs.edit'), controller.deletePort.bind(controller));
router.put('/port-details', requirePermission('admin.portboxnavs.edit'), validateDto(updatePortDetailsDto), controller.savePortDetails.bind(controller));

export default router;
