"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const data_source_1 = require("../../config/data-source");
const Payment_1 = require("../../database/entities/Payment");
const Recibo_1 = require("../../database/entities/Recibo");
const auth_1 = require("../../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
router.get('/', (0, auth_1.requirePermission)('admin.payments.index'), async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const perPage = Number(req.query.per_page || 15);
        const search = String(req.query.search || '').trim();
        const month = String(req.query.month || '').trim();
        const formapayId = String(req.query.formapay_id || '').trim();
        const qb = data_source_1.AppDataSource.getRepository(Payment_1.Payment)
            .createQueryBuilder('p')
            .leftJoinAndSelect('p.formapay', 'formapay')
            .orderBy('p.month', 'DESC')
            .addOrderBy('p.date', 'DESC');
        if (month) {
            qb.andWhere('p.month = :month', { month });
        }
        if (formapayId) {
            qb.andWhere('p.formapay_id = :fpId', { fpId: Number(formapayId) });
        }
        if (search) {
            qb.andWhere('(LOWER(p.codetransferencia) LIKE LOWER(:s) OR LOWER(p.detalle) LIKE LOWER(:s))', { s: `%${search}%` });
        }
        const [data, total] = await qb.skip((page - 1) * perPage).take(perPage).getManyAndCount();
        // Attach recibo + client info
        const reciboIds = data
            .filter((p) => p.paymentable_type === 'App\\Models\\Recibo')
            .map((p) => Number(p.paymentable_id));
        const recibos = reciboIds.length
            ? await data_source_1.AppDataSource.getRepository(Recibo_1.Recibo)
                .createQueryBuilder('r')
                .leftJoinAndSelect('r.client', 'client')
                .leftJoinAndSelect('r.network', 'network')
                .where('r.id IN (:...ids)', { ids: reciboIds })
                .getMany()
            : [];
        const recMap = new Map(recibos.map((r) => [Number(r.id), r]));
        const enriched = data.map((p) => ({
            ...p,
            recibo: p.paymentable_type === 'App\\Models\\Recibo' ? recMap.get(Number(p.paymentable_id)) || null : null,
        }));
        res.json({
            data: enriched,
            total,
            current_page: page,
            per_page: perPage,
            last_page: Math.max(1, Math.ceil(total / perPage)),
        });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
