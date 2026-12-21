import { Request, Response, NextFunction } from 'express';
import { NetworksService, NetworkFilters } from './networks.service';
import { getClienteByDocument } from '../shared/sunat.service';
import { Network } from '../../database/entities/Network';

const service = new NetworksService();

function extractFilters(req: Request): NetworkFilters {
  return {
    search: req.query.search as string | undefined,
    searchtype: req.query.searchtype as string | undefined,
    searchstatus: req.query.searchstatus as string | undefined,
    searchlocation: req.query.searchlocation as string | undefined,
    searchdireccion: req.query.searchdireccion as string | undefined,
    searchuser: req.query.searchuser as string | undefined,
    searchcode: req.query.searchcode as string | undefined,
  };
}

function isAdminUser(req: Request): boolean {
  const u = req.authUser;
  return Boolean(u && (u.is_admin === '1' || u.email === 'admin@gmail.com' || u.roles.includes('admin')));
}

export class NetworksController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page || 1);
      const perPage = Number(req.query.per_page || 15);
      const filters = extractFilters(req);
      res.json(await service.list(filters, page, perPage));
    } catch (err) {
      next(err);
    }
  }

  async meta(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.getMeta(extractFilters(req)));
    } catch (err) {
      next(err);
    }
  }

  async lookupClient(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await getClienteByDocument(String(req.params.document || ''));
      if (!result.success) {
        res.status(422).json({
          message: result.mensaje,
          errors: { document: [result.mensaje || 'No encontrado'] },
        });
        return;
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const net = await service.create(req.body, req.authUser!.id);
      res.status(201).json({ data: net, message: 'Servicio internet registrado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async show(req: Request, res: Response, next: NextFunction) {
    try {
      const net = await service.show(Number(req.params.id), req.authUser!.id, isAdminUser(req));
      res.json({ data: net });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const net = await service.update(Number(req.params.id), req.body, req.authUser!.id, isAdminUser(req));
      res.json({ data: net, message: 'Servicio internet actualizado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async suspender(req: Request, res: Response, next: NextFunction) {
    try {
      const net = await service.setStatus(Number(req.params.id), Network.SUSPENDIDO, req.authUser!.id, isAdminUser(req));
      res.json({ data: net, message: 'Servicio internet suspendido correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async reconectar(req: Request, res: Response, next: NextFunction) {
    try {
      const net = await service.setStatus(Number(req.params.id), Network.ACTIVO, req.authUser!.id, isAdminUser(req));
      res.json({ data: net, message: 'Servicio internet reconectado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await service.remove(Number(req.params.id), req.authUser!.id, isAdminUser(req));
      res.json({ message: 'Eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async addEquipo(req: Request, res: Response, next: NextFunction) {
    try {
      const eq = await service.addEquipo(Number(req.params.id), req.body);
      res.status(201).json({ data: eq, message: 'Equipo registrado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async updateEquipo(req: Request, res: Response, next: NextFunction) {
    try {
      const eq = await service.updateEquipo(Number(req.params.equipoId), req.body);
      res.json({ data: eq, message: 'Equipo actualizado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async deleteEquipo(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteEquipo(Number(req.params.equipoId));
      res.json({ message: 'Equipo eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async exportExcel(req: Request, res: Response, next: NextFunction) {
    try {
      const buf = await service.exportExcel(extractFilters(req));
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="clientes-internet-${Date.now()}.xlsx"`);
      res.send(buf);
    } catch (err) {
      next(err);
    }
  }

  async exportPdf(req: Request, res: Response, next: NextFunction) {
    try {
      const buf = await service.exportPdf(extractFilters(req));
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="clientes-internet-${Date.now()}.pdf"`);
      res.send(buf);
    } catch (err) {
      next(err);
    }
  }
}
