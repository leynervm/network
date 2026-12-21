"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NetworksController = void 0;
const networks_service_1 = require("./networks.service");
const sunat_service_1 = require("../shared/sunat.service");
const Network_1 = require("../../database/entities/Network");
const service = new networks_service_1.NetworksService();
function extractFilters(req) {
    return {
        search: req.query.search,
        searchtype: req.query.searchtype,
        searchstatus: req.query.searchstatus,
        searchlocation: req.query.searchlocation,
        searchdireccion: req.query.searchdireccion,
        searchuser: req.query.searchuser,
        searchcode: req.query.searchcode,
    };
}
function isAdminUser(req) {
    const u = req.authUser;
    return Boolean(u && (u.is_admin === '1' || u.email === 'admin@gmail.com' || u.roles.includes('admin')));
}
class NetworksController {
    async list(req, res, next) {
        try {
            const page = Number(req.query.page || 1);
            const perPage = Number(req.query.per_page || 15);
            const filters = extractFilters(req);
            res.json(await service.list(filters, page, perPage));
        }
        catch (err) {
            next(err);
        }
    }
    async meta(req, res, next) {
        try {
            res.json(await service.getMeta(extractFilters(req)));
        }
        catch (err) {
            next(err);
        }
    }
    async lookupClient(req, res, next) {
        try {
            const result = await (0, sunat_service_1.getClienteByDocument)(String(req.params.document || ''));
            if (!result.success) {
                res.status(422).json({
                    message: result.mensaje,
                    errors: { document: [result.mensaje || 'No encontrado'] },
                });
                return;
            }
            res.json(result);
        }
        catch (err) {
            next(err);
        }
    }
    async create(req, res, next) {
        try {
            const net = await service.create(req.body, req.authUser.id);
            res.status(201).json({ data: net, message: 'Servicio internet registrado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async show(req, res, next) {
        try {
            const net = await service.show(Number(req.params.id), req.authUser.id, isAdminUser(req));
            res.json({ data: net });
        }
        catch (err) {
            next(err);
        }
    }
    async update(req, res, next) {
        try {
            const net = await service.update(Number(req.params.id), req.body, req.authUser.id, isAdminUser(req));
            res.json({ data: net, message: 'Servicio internet actualizado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async suspender(req, res, next) {
        try {
            const net = await service.setStatus(Number(req.params.id), Network_1.Network.SUSPENDIDO, req.authUser.id, isAdminUser(req));
            res.json({ data: net, message: 'Servicio internet suspendido correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async reconectar(req, res, next) {
        try {
            const net = await service.setStatus(Number(req.params.id), Network_1.Network.ACTIVO, req.authUser.id, isAdminUser(req));
            res.json({ data: net, message: 'Servicio internet reconectado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async remove(req, res, next) {
        try {
            await service.remove(Number(req.params.id), req.authUser.id, isAdminUser(req));
            res.json({ message: 'Eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async addEquipo(req, res, next) {
        try {
            const eq = await service.addEquipo(Number(req.params.id), req.body);
            res.status(201).json({ data: eq, message: 'Equipo registrado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async updateEquipo(req, res, next) {
        try {
            const eq = await service.updateEquipo(Number(req.params.equipoId), req.body);
            res.json({ data: eq, message: 'Equipo actualizado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteEquipo(req, res, next) {
        try {
            await service.deleteEquipo(Number(req.params.equipoId));
            res.json({ message: 'Equipo eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async exportExcel(req, res, next) {
        try {
            const buf = await service.exportExcel(extractFilters(req));
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename="clientes-internet-${Date.now()}.xlsx"`);
            res.send(buf);
        }
        catch (err) {
            next(err);
        }
    }
    async exportPdf(req, res, next) {
        try {
            const buf = await service.exportPdf(extractFilters(req));
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="clientes-internet-${Date.now()}.pdf"`);
            res.send(buf);
        }
        catch (err) {
            next(err);
        }
    }
}
exports.NetworksController = NetworksController;
