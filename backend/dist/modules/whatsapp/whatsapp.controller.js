"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsappController = void 0;
const whatsapp_service_1 = require("./whatsapp.service");
const env_1 = require("../../config/env");
const service = new whatsapp_service_1.WhatsappService();
class WhatsappController {
    async status(_req, res, next) {
        try {
            res.json(await service.getStatus());
        }
        catch (err) {
            next(err);
        }
    }
    async qr(_req, res, next) {
        try {
            res.json(await service.getQr());
        }
        catch (err) {
            next(err);
        }
    }
    async disconnect(_req, res, next) {
        try {
            res.json(await service.disconnect());
        }
        catch (err) {
            next(err);
        }
    }
    async resetSessions(_req, res, next) {
        try {
            res.json(await service.resetContactSessions());
        }
        catch (err) {
            next(err);
        }
    }
    async sendMessage(req, res, next) {
        try {
            const { phone, message } = req.body;
            res.json(await service.sendMessage(phone, message));
        }
        catch (err) {
            next(err);
        }
    }
    async sendRecibo(req, res, next) {
        try {
            const reciboId = Number(req.params.id);
            const { phone, message } = req.body || {};
            res.json(await service.sendReciboPdf(reciboId, phone, message));
        }
        catch (err) {
            next(err);
        }
    }
    async webhook(req, res) {
        const providedKey = req.headers['x-api-key'] || req.body?.apiKey;
        if (providedKey !== env_1.env.whatsapp.apiKey) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const status = String(req.body?.status || 'DISCONNECTED');
        const isConnected = Boolean(req.body?.isConnected);
        const user = req.body?.user || null;
        service.updateWebhookState(status, isConnected, user);
        return res.json({ success: true, status, isConnected });
    }
}
exports.WhatsappController = WhatsappController;
