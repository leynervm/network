import { Request, Response, NextFunction } from 'express';
import { WhatsappService } from './whatsapp.service';
import { env } from '../../config/env';

const service = new WhatsappService();

export class WhatsappController {
  async status(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.getStatus());
    } catch (err) {
      next(err);
    }
  }

  async qr(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.getQr());
    } catch (err) {
      next(err);
    }
  }

  async disconnect(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.disconnect());
    } catch (err) {
      next(err);
    }
  }

  async resetSessions(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.resetContactSessions());
    } catch (err) {
      next(err);
    }
  }

  async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, message } = req.body;
      res.json(await service.sendMessage(phone, message));
    } catch (err) {
      next(err);
    }
  }

  async sendRecibo(req: Request, res: Response, next: NextFunction) {
    try {
      const reciboId = Number(req.params.id);
      const { phone, message } = req.body || {};
      res.json(await service.sendReciboPdf(reciboId, phone, message));
    } catch (err) {
      next(err);
    }
  }

  async webhook(req: Request, res: Response) {
    const providedKey = (req.headers['x-api-key'] as string) || req.body?.apiKey;
    if (providedKey !== env.whatsapp.apiKey) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const status = String(req.body?.status || 'DISCONNECTED');
    const isConnected = Boolean(req.body?.isConnected);
    const user = req.body?.user || null;

    service.updateWebhookState(status, isConnected, user);
    return res.json({ success: true, status, isConnected });
  }
}
