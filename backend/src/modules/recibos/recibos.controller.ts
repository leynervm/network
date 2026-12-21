import { Request, Response, NextFunction } from 'express';
import { RecibosService, ReciboFilters } from './recibos.service';

const service = new RecibosService();

function extractFilters(req: Request): ReciboFilters {
  return {
    search: req.query.search as string | undefined,
    searchmonth: req.query.searchmonth as string | undefined,
    searchtype: req.query.searchtype as string | undefined,
    searchstatus: req.query.searchstatus as string | undefined,
    searchlocation: req.query.searchlocation as string | undefined,
    searchuser: req.query.searchuser as string | undefined,
    network_id: req.query.network_id as string | undefined,
  };
}

export class RecibosController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page || 1);
      const perPage = Number(req.query.per_page || 15);
      res.json(await service.list(extractFilters(req), page, perPage));
    } catch (err) {
      next(err);
    }
  }

  async meta(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.getMeta());
    } catch (err) {
      next(err);
    }
  }

  async bulkDirecciones(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getBulkDirecciones({
        month: req.query.month as string | undefined,
        searchuser: req.query.searchuser ? Number(req.query.searchuser) : null,
        type: req.query.type as string | undefined,
        ubigeo_id: req.query.ubigeo_id ? Number(req.query.ubigeo_id) : null,
      });
      res.json({ data });
    } catch (err) {
      next(err);
    }
  }

  async createBulk(req: Request, res: Response, next: NextFunction) {
    try {
      const created = await service.createBulk(req.body);
      res.status(201).json({ data: created, message: 'Recibos generados correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async createSingle(req: Request, res: Response, next: NextFunction) {
    try {
      const recibo = await service.createSingle(req.body);
      res.status(201).json({ data: recibo, message: 'Recibo generado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async pay(req: Request, res: Response, next: NextFunction) {
    try {
      const recibo = await service.pay(Number(req.params.id), req.body);
      res.json({ data: recibo, message: 'Recibo pagado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async deletePayment(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deletePayment(Number(req.params.id));
      res.json({ message: 'Pago anulado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteRecibo(Number(req.params.id));
      res.json({ message: 'Recibo eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async print(req: Request, res: Response, next: NextFunction) {
    try {
      const buf = await service.printTicketPdf(Number(req.params.id));
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="recibo-${req.params.id}.pdf"`);
      res.send(buf);
    } catch (err) {
      next(err);
    }
  }

  async exportExcel(req: Request, res: Response, next: NextFunction) {
    try {
      const buf = await service.exportExcel(extractFilters(req));
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="recibos-${Date.now()}.xlsx"`);
      res.send(buf);
    } catch (err) {
      next(err);
    }
  }

  async exportPdf(req: Request, res: Response, next: NextFunction) {
    try {
      const buf = await service.exportPdf(extractFilters(req));
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="recibos-${Date.now()}.pdf"`);
      res.send(buf);
    } catch (err) {
      next(err);
    }
  }
}
