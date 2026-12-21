"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsappService = void 0;
const axios_1 = __importDefault(require("axios"));
const dayjs_1 = __importDefault(require("dayjs"));
require("dayjs/locale/es");
const env_1 = require("../../config/env");
const data_source_1 = require("../../config/data-source");
const Recibo_1 = require("../../database/entities/Recibo");
const recibos_service_1 = require("../recibos/recibos.service");
const errorHandler_1 = require("../../middlewares/errorHandler");
dayjs_1.default.locale('es');
class WhatsappService {
    reciboRepo = data_source_1.AppDataSource.getRepository(Recibo_1.Recibo);
    recibosService = new recibos_service_1.RecibosService();
    lastWebhookState = {
        status: 'DISCONNECTED',
        isConnected: false,
        user: null,
    };
    client() {
        return axios_1.default.create({
            baseURL: env_1.env.whatsapp.serviceUrl,
            timeout: env_1.env.whatsapp.timeout,
            headers: {
                'x-api-key': env_1.env.whatsapp.apiKey,
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
        });
    }
    formatPhone(phone) {
        if (!phone)
            return null;
        let clean = phone.toString().replace(/\D/g, '');
        if (!clean)
            return null;
        const cc = env_1.env.whatsapp.defaultCountryCode || '51';
        if (clean.length === 9 && !clean.startsWith(cc)) {
            clean = `${cc}${clean}`;
        }
        return clean;
    }
    updateWebhookState(status, isConnected, user) {
        this.lastWebhookState = { status, isConnected, user };
    }
    getLastWebhookState() {
        return this.lastWebhookState;
    }
    async getStatus() {
        try {
            const { data } = await this.client().get('/api/status');
            return {
                ...data,
                serviceUrl: env_1.env.whatsapp.serviceUrl,
            };
        }
        catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Servicio WhatsApp no disponible';
            return {
                success: false,
                status: err?.response ? 'SERVICE_ERROR' : 'OFFLINE',
                isConnected: false,
                serviceUrl: env_1.env.whatsapp.serviceUrl,
                message: `No se pudo conectar al microservicio de WhatsApp (${env_1.env.whatsapp.serviceUrl}): ${msg}`,
            };
        }
    }
    async getQr() {
        try {
            const { data } = await this.client().get('/api/qr');
            return data;
        }
        catch (err) {
            return {
                success: false,
                status: 'OFFLINE',
                message: err?.response?.data?.message || `Error al obtener QR: ${err?.message}`,
            };
        }
    }
    async disconnect() {
        try {
            const { data } = await this.client().post('/api/disconnect');
            return data;
        }
        catch (err) {
            return {
                success: false,
                message: err?.response?.data?.message || `Error al desvincular: ${err?.message}`,
            };
        }
    }
    async resetContactSessions() {
        try {
            const { data } = await this.client().post('/api/reset-contact-sessions');
            return data;
        }
        catch (err) {
            return {
                success: false,
                message: err?.response?.data?.message || `Error al restablecer sesiones: ${err?.message}`,
            };
        }
    }
    async sendMessage(phone, message) {
        const raw = (phone || '').trim();
        const text = (message || '').trim();
        if (!raw || raw.replace(/\D/g, '').length < 8 || raw.replace(/\D/g, '').length > 15) {
            throw new errorHandler_1.AppError('Ingrese un número de teléfono válido (8 a 15 dígitos).', 422);
        }
        if (text.length < 2) {
            throw new errorHandler_1.AppError('Ingrese un mensaje válido.', 422);
        }
        const cleanPhone = this.formatPhone(raw);
        if (!cleanPhone) {
            throw new errorHandler_1.AppError('El número de teléfono proporcionado no es válido.', 422);
        }
        try {
            const { data } = await this.client().post('/api/send-message', {
                phone: cleanPhone,
                message: text,
            });
            return data;
        }
        catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Error enviando mensaje';
            throw new errorHandler_1.AppError(msg, err?.response?.status || 502);
        }
    }
    async sendPdf(phone, pdfBase64, filename, caption = '') {
        const cleanPhone = this.formatPhone(phone);
        if (!cleanPhone) {
            throw new errorHandler_1.AppError('El número de teléfono proporcionado no es válido.', 422);
        }
        try {
            const { data } = await this.client().post('/api/send-pdf', {
                phone: cleanPhone,
                pdfBase64,
                filename,
                caption,
            });
            return data;
        }
        catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Error enviando PDF por WhatsApp';
            throw new errorHandler_1.AppError(msg, err?.response?.status || 502);
        }
    }
    buildReciboMessage(recibo) {
        const monthLabel = (0, dayjs_1.default)(`${recibo.month}-01`).locale('es').format('MMMM YYYY').toUpperCase();
        const dueDateLabel = (0, dayjs_1.default)(recibo.vencimiento).locale('es').format('DD/MM/YYYY');
        return (`*📄 RESUMEN DE COMPROBANTE - RED CENTER*\n\n` +
            `*Cliente:* ${recibo.client?.name || ''}\n` +
            `*Nro. Recibo:* ${recibo.seriecompleta}\n` +
            `*Mes de Servicio:* ${monthLabel}\n` +
            `*Servicio:* ${recibo.network?.type || ''}\n` +
            `*Total a Pagar:* S/. ${Number(recibo.total).toFixed(2)}\n` +
            `*Fecha de Vencimiento:* ${dueDateLabel}\n\n` +
            `Estimado cliente, le remitimos su recibo de pago. Agradecemos su puntualidad.`);
    }
    async sendReciboPdf(reciboId, customPhone, customMessage) {
        const recibo = await this.reciboRepo.findOne({
            where: { id: reciboId },
            relations: ['client', 'network'],
        });
        if (!recibo) {
            throw new errorHandler_1.AppError('Recibo no encontrado.', 404);
        }
        const rawPhone = (customPhone ?? recibo.network?.telefono ?? '').trim();
        const cleanPhone = this.formatPhone(rawPhone);
        if (!cleanPhone) {
            throw new errorHandler_1.AppError('El cliente no tiene un número de teléfono válido registrado.', 422);
        }
        const pdfBuffer = await this.recibosService.printTicketPdf(reciboId);
        const pdfBase64 = pdfBuffer.toString('base64');
        const monthMmYyyy = (0, dayjs_1.default)(`${recibo.month}-01`).format('MMYYYY');
        const filename = `${recibo.client?.document || 'recibo'}-${monthMmYyyy}-${recibo.seriecompleta}.pdf`;
        const caption = customMessage && customMessage.trim() ? customMessage.trim() : this.buildReciboMessage(recibo);
        return this.sendPdf(cleanPhone, pdfBase64, filename, caption);
    }
}
exports.WhatsappService = WhatsappService;
