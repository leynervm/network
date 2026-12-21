"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecibosController = void 0;
const recibos_service_1 = require("./recibos.service");
const service = new recibos_service_1.RecibosService();
function extractFilters(req) {
    return {
        search: req.query.search,
        searchmonth: req.query.searchmonth,
        searchtype: req.query.searchtype,
        searchstatus: req.query.searchstatus,
        searchlocation: req.query.searchlocation,
        searchuser: req.query.searchuser,
        network_id: req.query.network_id,
    };
}
class RecibosController {
    async list(req, res, next) {
        try {
            const page = Number(req.query.page || 1);
            const perPage = Number(req.query.per_page || 15);
            res.json(await service.list(extractFilters(req), page, perPage));
        }
        catch (err) {
            next(err);
        }
    }
    async meta(_req, res, next) {
        try {
            res.json(await service.getMeta());
        }
        catch (err) {
            next(err);
        }
    }
    async bulkDirecciones(req, res, next) {
        try {
            const data = await service.getBulkDirecciones({
                month: req.query.month,
                searchuser: req.query.searchuser ? Number(req.query.searchuser) : null,
                type: req.query.type,
                ubigeo_id: req.query.ubigeo_id ? Number(req.query.ubigeo_id) : null,
            });
            res.json({ data });
        }
        catch (err) {
            next(err);
        }
    }
    async createBulk(req, res, next) {
        try {
            const created = await service.createBulk(req.body);
            res.status(201).json({ data: created, message: 'Recibos generados correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async createSingle(req, res, next) {
        try {
            const recibo = await service.createSingle(req.body);
            res.status(201).json({ data: recibo, message: 'Recibo generado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async pay(req, res, next) {
        try {
            const recibo = await service.pay(Number(req.params.id), req.body);
            res.json({ data: recibo, message: 'Recibo pagado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async deletePayment(req, res, next) {
        try {
            await service.deletePayment(Number(req.params.id));
            res.json({ message: 'Pago anulado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async remove(req, res, next) {
        try {
            await service.deleteRecibo(Number(req.params.id));
            res.json({ message: 'Recibo eliminado correctamente' });
        }
        catch (err) {
            next(err);
        }
    }
    async print(req, res, next) {
        try {
            const buf = await service.printTicketPdf(Number(req.params.id));
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename="recibo-${req.params.id}.pdf"`);
            res.send(buf);
        }
        catch (err) {
            next(err);
        }
    }
    async exportExcel(req, res, next) {
        try {
            const buf = await service.exportExcel(extractFilters(req));
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename="recibos-${Date.now()}.xlsx"`);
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
            res.setHeader('Content-Disposition', `attachment; filename="recibos-${Date.now()}.pdf"`);
            res.send(buf);
        }
        catch (err) {
            next(err);
        }
    }
}
exports.RecibosController = RecibosController;
