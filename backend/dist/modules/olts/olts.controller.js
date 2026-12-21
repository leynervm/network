"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OltsController = void 0;
const olts_service_1 = require("./olts.service");
const service = new olts_service_1.OltsService();
class OltsController {
    async list(req, res, next) {
        try {
            const page = Number(req.query.page || 1);
            const perPage = Number(req.query.per_page || 15);
            res.json(await service.listOlts(page, perPage));
        }
        catch (err) {
            next(err);
        }
    }
    async create(req, res, next) {
        try {
            const olt = await service.createOlt(req.body.name, req.body.outs);
            res.status(201).json({ data: olt, message: 'OLT registrado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async update(req, res, next) {
        try {
            const olt = await service.updateOlt(Number(req.params.id), req.body.name, req.body.outs);
            res.json({ data: olt, message: 'OLT actualizado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async remove(req, res, next) {
        try {
            await service.deleteOlt(Number(req.params.id));
            res.json({ message: 'OLT eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async show(req, res, next) {
        try {
            const olt = await service.showOlt(Number(req.params.id));
            res.json({ data: olt });
        }
        catch (err) {
            next(err);
        }
    }
    async createSpliter(req, res, next) {
        try {
            const result = await service.createSpliter(Number(req.params.oltId), req.body);
            res.status(201).json({ data: result, message: 'Spliter registrado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async updateSpliter(req, res, next) {
        try {
            const result = await service.updateSpliter(Number(req.params.id), req.body);
            res.json({ data: result, message: 'Spliter actualizado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteSpliter(req, res, next) {
        try {
            await service.deleteSpliter(Number(req.params.id));
            res.json({ message: 'Spliter eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async createBoxnav(req, res, next) {
        try {
            const result = await service.createBoxnav(Number(req.params.spliterId), req.body);
            res.status(201).json({ data: result, message: 'CAJA NAP registrado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async updateBoxnav(req, res, next) {
        try {
            const result = await service.updateBoxnav(Number(req.params.id), req.body);
            res.json({ data: result, message: 'CAJA NAP actualizado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteBoxnav(req, res, next) {
        try {
            await service.deleteBoxnav(Number(req.params.id));
            res.json({ message: 'Caja NAP eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async addPort(req, res, next) {
        try {
            const result = await service.addPortToBoxnav(Number(req.params.boxnavId), req.body.code);
            res.status(201).json({ data: result, message: 'Puerto CAJA NAP registrado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async deletePort(req, res, next) {
        try {
            await service.deletePortboxnav(Number(req.params.id));
            res.json({ message: 'Eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async savePortDetails(req, res, next) {
        try {
            const result = await service.savePortDetails(req.body);
            res.json({ data: result, message: 'Detalles de puerto guardados' });
        }
        catch (err) {
            next(err);
        }
    }
}
exports.OltsController = OltsController;
