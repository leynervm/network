import { Request, Response, NextFunction } from 'express';
import { OltsService } from './olts.service';

const service = new OltsService();

export class OltsController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page || 1);
      const perPage = Number(req.query.per_page || 15);
      res.json(await service.listOlts(page, perPage));
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const olt = await service.createOlt(req.body.name, req.body.outs);
      res.status(201).json({ data: olt, message: 'OLT registrado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const olt = await service.updateOlt(Number(req.params.id), req.body.name, req.body.outs);
      res.json({ data: olt, message: 'OLT actualizado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteOlt(Number(req.params.id));
      res.json({ message: 'OLT eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async show(req: Request, res: Response, next: NextFunction) {
    try {
      const olt = await service.showOlt(Number(req.params.id));
      res.json({ data: olt });
    } catch (err) {
      next(err);
    }
  }

  async createSpliter(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createSpliter(Number(req.params.oltId), req.body);
      res.status(201).json({ data: result, message: 'Spliter registrado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async updateSpliter(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.updateSpliter(Number(req.params.id), req.body);
      res.json({ data: result, message: 'Spliter actualizado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async deleteSpliter(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteSpliter(Number(req.params.id));
      res.json({ message: 'Spliter eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async createBoxnav(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createBoxnav(Number(req.params.spliterId), req.body);
      res.status(201).json({ data: result, message: 'CAJA NAP registrado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async updateBoxnav(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.updateBoxnav(Number(req.params.id), req.body);
      res.json({ data: result, message: 'CAJA NAP actualizado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async deleteBoxnav(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteBoxnav(Number(req.params.id));
      res.json({ message: 'Caja NAP eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async addPort(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.addPortToBoxnav(Number(req.params.boxnavId), req.body.code);
      res.status(201).json({ data: result, message: 'Puerto CAJA NAP registrado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async deletePort(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deletePortboxnav(Number(req.params.id));
      res.json({ message: 'Eliminado correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async savePortDetails(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.savePortDetails(req.body);
      res.json({ data: result, message: 'Detalles de puerto guardados' });
    } catch (err) {
      next(err);
    }
  }
}
