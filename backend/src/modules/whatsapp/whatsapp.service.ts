import axios, { AxiosInstance } from 'axios';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { env } from '../../config/env';
import { AppDataSource } from '../../config/data-source';
import { Recibo } from '../../database/entities/Recibo';
import { RecibosService } from '../recibos/recibos.service';
import { AppError } from '../../middlewares/errorHandler';

dayjs.locale('es');

export interface WhatsappStatusPayload {
  success: boolean;
  status: string;
  isConnected: boolean;
  user?: { id?: string; name?: string; phone?: string } | null;
  hasQr?: boolean;
  qrCode?: string | null;
  lastConnectedAt?: string | null;
  serviceUrl?: string;
  message?: string;
}

export class WhatsappService {
  private reciboRepo = AppDataSource.getRepository(Recibo);
  private recibosService = new RecibosService();

  private lastWebhookState: { status: string; isConnected: boolean; user: unknown } = {
    status: 'DISCONNECTED',
    isConnected: false,
    user: null,
  };

  private client(): AxiosInstance {
    return axios.create({
      baseURL: env.whatsapp.serviceUrl,
      timeout: env.whatsapp.timeout,
      headers: {
        'x-api-key': env.whatsapp.apiKey,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  formatPhone(phone?: string | null): string | null {
    if (!phone) return null;
    let clean = phone.toString().replace(/\D/g, '');
    if (!clean) return null;

    const cc = env.whatsapp.defaultCountryCode || '51';
    if (clean.length === 9 && !clean.startsWith(cc)) {
      clean = `${cc}${clean}`;
    }
    return clean;
  }

  updateWebhookState(status: string, isConnected: boolean, user: unknown) {
    this.lastWebhookState = { status, isConnected, user };
  }

  getLastWebhookState() {
    return this.lastWebhookState;
  }

  async getStatus(): Promise<WhatsappStatusPayload> {
    try {
      const { data } = await this.client().get<WhatsappStatusPayload>('/api/status');
      return {
        ...data,
        serviceUrl: env.whatsapp.serviceUrl,
      };
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Servicio WhatsApp no disponible';
      return {
        success: false,
        status: err?.response ? 'SERVICE_ERROR' : 'OFFLINE',
        isConnected: false,
        serviceUrl: env.whatsapp.serviceUrl,
        message: `No se pudo conectar al microservicio de WhatsApp (${env.whatsapp.serviceUrl}): ${msg}`,
      };
    }
  }

  async getQr() {
    try {
      const { data } = await this.client().get('/api/qr');
      return data;
    } catch (err: any) {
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
    } catch (err: any) {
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
    } catch (err: any) {
      return {
        success: false,
        message: err?.response?.data?.message || `Error al restablecer sesiones: ${err?.message}`,
      };
    }
  }

  async sendMessage(phone: string, message: string) {
    const raw = (phone || '').trim();
    const text = (message || '').trim();
    if (!raw || raw.replace(/\D/g, '').length < 8 || raw.replace(/\D/g, '').length > 15) {
      throw new AppError('Ingrese un número de teléfono válido (8 a 15 dígitos).', 422);
    }
    if (text.length < 2) {
      throw new AppError('Ingrese un mensaje válido.', 422);
    }

    const cleanPhone = this.formatPhone(raw);
    if (!cleanPhone) {
      throw new AppError('El número de teléfono proporcionado no es válido.', 422);
    }

    try {
      const { data } = await this.client().post('/api/send-message', {
        phone: cleanPhone,
        message: text,
      });
      return data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Error enviando mensaje';
      throw new AppError(msg, err?.response?.status || 502);
    }
  }

  async sendPdf(phone: string, pdfBase64: string, filename: string, caption = '') {
    const cleanPhone = this.formatPhone(phone);
    if (!cleanPhone) {
      throw new AppError('El número de teléfono proporcionado no es válido.', 422);
    }

    try {
      const { data } = await this.client().post('/api/send-pdf', {
        phone: cleanPhone,
        pdfBase64,
        filename,
        caption,
      });
      return data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Error enviando PDF por WhatsApp';
      throw new AppError(msg, err?.response?.status || 502);
    }
  }

  buildReciboMessage(recibo: Recibo): string {
    const monthLabel = dayjs(`${recibo.month}-01`).locale('es').format('MMMM YYYY').toUpperCase();
    const dueDateLabel = dayjs(recibo.vencimiento).locale('es').format('DD/MM/YYYY');

    return (
      `*📄 RESUMEN DE COMPROBANTE - RED CENTER*\n\n` +
      `*Cliente:* ${recibo.client?.name || ''}\n` +
      `*Nro. Recibo:* ${recibo.seriecompleta}\n` +
      `*Mes de Servicio:* ${monthLabel}\n` +
      `*Servicio:* ${recibo.network?.type || ''}\n` +
      `*Total a Pagar:* S/. ${Number(recibo.total).toFixed(2)}\n` +
      `*Fecha de Vencimiento:* ${dueDateLabel}\n\n` +
      `Estimado cliente, le remitimos su recibo de pago. Agradecemos su puntualidad.`
    );
  }

  async sendReciboPdf(reciboId: number, customPhone?: string, customMessage?: string) {
    const recibo = await this.reciboRepo.findOne({
      where: { id: reciboId },
      relations: ['client', 'network'],
    });

    if (!recibo) {
      throw new AppError('Recibo no encontrado.', 404);
    }

    const rawPhone = (customPhone ?? recibo.network?.telefono ?? '').trim();
    const cleanPhone = this.formatPhone(rawPhone);
    if (!cleanPhone) {
      throw new AppError('El cliente no tiene un número de teléfono válido registrado.', 422);
    }

    const pdfBuffer = await this.recibosService.printTicketPdf(reciboId);
    const pdfBase64 = pdfBuffer.toString('base64');

    const monthMmYyyy = dayjs(`${recibo.month}-01`).format('MMYYYY');
    const filename = `${recibo.client?.document || 'recibo'}-${monthMmYyyy}-${recibo.seriecompleta}.pdf`;
    const caption = customMessage && customMessage.trim() ? customMessage.trim() : this.buildReciboMessage(recibo);

    return this.sendPdf(cleanPhone, pdfBase64, filename, caption);
  }
}
