"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const data_source_1 = require("../../config/data-source");
const Client_1 = require("../../database/entities/Client");
const Formapay_1 = require("../../database/entities/Formapay");
const Network_1 = require("../../database/entities/Network");
const Recibo_1 = require("../../database/entities/Recibo");
const Payment_1 = require("../../database/entities/Payment");
const auth_1 = require("../../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth, (0, auth_1.requirePermission)('admin.reports.index'));
router.get('/networks', async (req, res, next) => {
    try {
        const clientId = req.query.client_id ? Number(req.query.client_id) : null;
        const status = req.query.status;
        const type = req.query.type;
        const qb = data_source_1.AppDataSource.getRepository(Network_1.Network)
            .createQueryBuilder('n')
            .leftJoinAndSelect('n.client', 'client')
            .leftJoinAndSelect('n.ubigeo', 'ubigeo')
            .orderBy('n.date', 'DESC');
        if (clientId)
            qb.andWhere('n.client_id = :clientId', { clientId });
        if (status)
            qb.andWhere('n.status = :status', { status });
        if (type)
            qb.andWhere('n.type = :type', { type });
        const networks = await qb.getMany();
        const clients = await data_source_1.AppDataSource.getRepository(Client_1.Client)
            .createQueryBuilder('c')
            .innerJoin('c.networks', 'n')
            .groupBy('c.id')
            .orderBy('c.name', 'ASC')
            .getMany();
        res.json({ data: networks, clients });
    }
    catch (err) {
        next(err);
    }
});
router.get('/payments', async (req, res, next) => {
    try {
        const formapayId = req.query.formapay_id ? Number(req.query.formapay_id) : null;
        const month = req.query.month;
        const qb = data_source_1.AppDataSource.getRepository(Payment_1.Payment)
            .createQueryBuilder('p')
            .leftJoinAndSelect('p.formapay', 'formapay')
            .orderBy('p.date', 'DESC');
        if (formapayId)
            qb.andWhere('p.formapay_id = :fpId', { fpId: formapayId });
        if (month)
            qb.andWhere('p.month = :month', { month });
        const payments = await qb.getMany();
        const formapays = await data_source_1.AppDataSource.getRepository(Formapay_1.Formapay).find({ order: { id: 'ASC' } });
        const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
        res.json({ data: payments, formapays, total_amount: totalAmount.toFixed(2) });
    }
    catch (err) {
        next(err);
    }
});
router.get('/recibos', async (req, res, next) => {
    try {
        const month = req.query.month;
        const status = req.query.status;
        const qb = data_source_1.AppDataSource.getRepository(Recibo_1.Recibo)
            .createQueryBuilder('r')
            .leftJoinAndSelect('r.client', 'client')
            .leftJoinAndSelect('r.network', 'network')
            .orderBy('r.date', 'DESC');
        if (month)
            qb.andWhere('r.month = :month', { month });
        if (status === 'PAGADO') {
            qb.andWhere(`EXISTS (SELECT 1 FROM payments p WHERE p.paymentable_type = :payType AND p.paymentable_id = r.id)`, { payType: 'App\\Models\\Recibo' });
        }
        else if (status === 'PENDIENTE') {
            qb.andWhere(`NOT EXISTS (SELECT 1 FROM payments p WHERE p.paymentable_type = :payType AND p.paymentable_id = r.id)`, { payType: 'App\\Models\\Recibo' });
        }
        const recibos = await qb.getMany();
        const totalAmount = recibos.reduce((sum, r) => sum + Number(r.total), 0);
        res.json({ data: recibos, total_amount: totalAmount.toFixed(2) });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
