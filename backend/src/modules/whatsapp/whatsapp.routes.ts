import { Router } from 'express';
import { WhatsappController } from './whatsapp.controller';
import { requireAuth, requirePermission } from '../../middlewares/auth';

const router = Router();
const controller = new WhatsappController();

// Webhook interno del microservicio whatsapp-service (protegido por x-api-key)
router.post('/webhook', controller.webhook.bind(controller));

router.use(requireAuth);

router.get('/status', controller.status.bind(controller));
router.get('/qr', controller.qr.bind(controller));
router.post('/disconnect', controller.disconnect.bind(controller));
router.post('/reset-sessions', controller.resetSessions.bind(controller));
router.post('/send-message', controller.sendMessage.bind(controller));
router.post('/send-recibo/:id', requirePermission('admin.recibos.print'), controller.sendRecibo.bind(controller));

export default router;
