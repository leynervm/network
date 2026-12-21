"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const data_source_1 = require("../../config/data-source");
const YapeNotification_1 = require("../../database/entities/YapeNotification");
const auth_1 = require("../../middlewares/auth");
const errorHandler_1 = require("../../middlewares/errorHandler");
const router = (0, express_1.Router)();
// Public webhook endpoint (MacroDroid)
router.post('/webhook', async (req, res) => {
    try {
        const repo = data_source_1.AppDataSource.getRepository(YapeNotification_1.YapeNotification);
        const notification = await repo.save(repo.create({
            title: req.body?.title || 'Sin título',
            content: req.body?.content || '',
        }));
        res.status(200).json({
            status: 'success',
            message: 'Notificación guardada correctamente',
            data: notification,
        });
    }
    catch (err) {
        console.error('[YapeWebhook]', err);
        res.status(500).json({
            status: 'error',
            message: 'Ocurrió un error al procesar el webhook',
        });
    }
});
router.get('/', auth_1.requireAuth, (0, auth_1.requirePermission)('admin.yape.notifications'), async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const perPage = Number(req.query.per_page || 15);
        const search = String(req.query.search || '').trim();
        const qb = data_source_1.AppDataSource.getRepository(YapeNotification_1.YapeNotification)
            .createQueryBuilder('y')
            .orderBy('y.id', 'DESC');
        if (search) {
            qb.where('LOWER(y.title) LIKE LOWER(:s) OR LOWER(y.content) LIKE LOWER(:s)', { s: `%${search}%` });
        }
        const [data, total] = await qb.skip((page - 1) * perPage).take(perPage).getManyAndCount();
        res.json({ data, total, current_page: page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/:id', auth_1.requireAuth, (0, auth_1.requirePermission)('admin.yape.delete'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const repo = data_source_1.AppDataSource.getRepository(YapeNotification_1.YapeNotification);
        const item = await repo.findOne({ where: { id } });
        if (!item)
            throw new errorHandler_1.AppError('Notificación no encontrada.', 404);
        await repo.delete({ id });
        res.json({ message: 'Notificación eliminada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
