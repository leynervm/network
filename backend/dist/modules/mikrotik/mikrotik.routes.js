"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const data_source_1 = require("../../config/data-source");
const Network_1 = require("../../database/entities/Network");
const auth_1 = require("../../middlewares/auth");
const errorHandler_1 = require("../../middlewares/errorHandler");
const mikrotik_service_1 = require("./mikrotik.service");
const router = (0, express_1.Router)();
const mikrotik = new mikrotik_service_1.MikrotikService();
router.use(auth_1.requireAuth);
router.get('/status', async (_req, res, next) => {
    try {
        res.json(await mikrotik.testConnection());
    }
    catch (err) {
        next(err);
    }
});
router.get('/profiles', async (_req, res, next) => {
    try {
        const profiles = await mikrotik.getProfiles();
        res.json({ data: profiles });
    }
    catch (err) {
        next(err);
    }
});
router.get('/active', (0, auth_1.requirePermission)('admin.networks.index'), async (_req, res, next) => {
    try {
        const active = await mikrotik.getActiveConnections();
        res.json({ data: active });
    }
    catch (err) {
        next(err);
    }
});
router.post('/networks/:id/alta', (0, auth_1.requirePermission)('admin.networks.edit'), async (req, res, next) => {
    try {
        const network = await data_source_1.AppDataSource.getRepository(Network_1.Network).findOne({
            where: { id: Number(req.params.id) },
            relations: ['client'],
        });
        if (!network)
            throw new errorHandler_1.AppError('Servicio no encontrado.', 404);
        const result = await mikrotik.provisionPppoe(network, true);
        res.json({ ...result, message: 'Cliente dado de alta en MikroTik PPPoE' });
    }
    catch (err) {
        next(err);
    }
});
router.post('/networks/:id/suspender', (0, auth_1.requirePermission)('admin.networks.edit'), async (req, res, next) => {
    try {
        const network = await data_source_1.AppDataSource.getRepository(Network_1.Network).findOne({
            where: { id: Number(req.params.id) },
        });
        if (!network)
            throw new errorHandler_1.AppError('Servicio no encontrado.', 404);
        network.status = Network_1.Network.SUSPENDIDO;
        await data_source_1.AppDataSource.getRepository(Network_1.Network).save(network);
        const result = await mikrotik.suspendPppoe(network, true);
        res.json({ ...result, message: 'Línea PPPoE suspendida y desconectada en MikroTik' });
    }
    catch (err) {
        next(err);
    }
});
router.post('/networks/:id/reconectar', (0, auth_1.requirePermission)('admin.networks.edit'), async (req, res, next) => {
    try {
        const network = await data_source_1.AppDataSource.getRepository(Network_1.Network).findOne({
            where: { id: Number(req.params.id) },
            relations: ['client'],
        });
        if (!network)
            throw new errorHandler_1.AppError('Servicio no encontrado.', 404);
        network.status = Network_1.Network.ACTIVO;
        await data_source_1.AppDataSource.getRepository(Network_1.Network).save(network);
        const result = await mikrotik.reconnectPppoe(network, true);
        res.json({ ...result, message: 'Línea PPPoE reconectada en MikroTik' });
    }
    catch (err) {
        next(err);
    }
});
router.post('/networks/:id/cortar', (0, auth_1.requirePermission)('admin.networks.delete'), async (req, res, next) => {
    try {
        const network = await data_source_1.AppDataSource.getRepository(Network_1.Network).findOne({
            where: { id: Number(req.params.id) },
        });
        if (!network)
            throw new errorHandler_1.AppError('Servicio no encontrado.', 404);
        network.status = Network_1.Network.SUSPENDIDO;
        await data_source_1.AppDataSource.getRepository(Network_1.Network).save(network);
        const result = await mikrotik.cutPppoe(network, true);
        res.json({ ...result, message: 'Línea PPPoE cortada y eliminada de MikroTik' });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
