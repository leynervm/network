"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const whatsapp_controller_1 = require("./whatsapp.controller");
const auth_1 = require("../../middlewares/auth");
const router = (0, express_1.Router)();
const controller = new whatsapp_controller_1.WhatsappController();
// Webhook interno del microservicio whatsapp-service (protegido por x-api-key)
router.post('/webhook', controller.webhook.bind(controller));
router.use(auth_1.requireAuth);
router.get('/status', controller.status.bind(controller));
router.get('/qr', controller.qr.bind(controller));
router.post('/disconnect', controller.disconnect.bind(controller));
router.post('/reset-sessions', controller.resetSessions.bind(controller));
router.post('/send-message', controller.sendMessage.bind(controller));
router.post('/send-recibo/:id', (0, auth_1.requirePermission)('admin.recibos.print'), controller.sendRecibo.bind(controller));
exports.default = router;
