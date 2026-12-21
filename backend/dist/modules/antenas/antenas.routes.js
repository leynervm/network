"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const typeorm_1 = require("typeorm");
const data_source_1 = require("../../config/data-source");
const Antena_1 = require("../../database/entities/Antena");
const auth_1 = require("../../middlewares/auth");
const validateDto_1 = require("../../middlewares/validateDto");
const errorHandler_1 = require("../../middlewares/errorHandler");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const antenaDto = zod_1.z.object({
    name: zod_1.z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres.').max(255),
    direccion: zod_1.z.string().trim().nullable().optional(),
});
router.get('/', (0, auth_1.requirePermission)('admin.antenas.index'), async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const perPage = Number(req.query.per_page || 15);
        const repo = data_source_1.AppDataSource.getRepository(Antena_1.Antena);
        const [data, total] = await repo.findAndCount({
            order: { id: 'ASC' },
            skip: (page - 1) * perPage,
            take: perPage,
        });
        res.json({ data, total, current_page: page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) });
    }
    catch (err) {
        next(err);
    }
});
router.get('/all', async (_req, res, next) => {
    try {
        const data = await data_source_1.AppDataSource.getRepository(Antena_1.Antena).find({ order: { name: 'ASC' } });
        res.json({ data });
    }
    catch (err) {
        next(err);
    }
});
router.post('/', (0, auth_1.requirePermission)('admin.antenas.create'), (0, validateDto_1.validateDto)(antenaDto), async (req, res, next) => {
    try {
        const repo = data_source_1.AppDataSource.getRepository(Antena_1.Antena);
        const exists = await repo.findOne({ where: { name: req.body.name } });
        if (exists)
            throw new errorHandler_1.ValidationError({ name: ['La antena ya está registrada.'] });
        const antena = await repo.save(repo.create({ name: req.body.name, direccion: req.body.direccion || null }));
        res.status(201).json({ data: antena, message: 'Antena registrada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.requirePermission)('admin.antenas.edit'), (0, validateDto_1.validateDto)(antenaDto), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const repo = data_source_1.AppDataSource.getRepository(Antena_1.Antena);
        const antena = await repo.findOne({ where: { id } });
        if (!antena)
            throw new errorHandler_1.AppError('Antena no encontrada.', 404);
        const dup = await repo.findOne({ where: { name: req.body.name, id: (0, typeorm_1.Not)(id) } });
        if (dup)
            throw new errorHandler_1.ValidationError({ name: ['El nombre ya está en uso.'] });
        antena.name = req.body.name;
        antena.direccion = req.body.direccion ?? null;
        await repo.save(antena);
        res.json({ data: antena, message: 'Antena actualizada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/:id', (0, auth_1.requirePermission)('admin.antenas.delete'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const repo = data_source_1.AppDataSource.getRepository(Antena_1.Antena);
        const antena = await repo.findOne({ where: { id } });
        if (!antena)
            throw new errorHandler_1.AppError('Antena no encontrada.', 404);
        await repo.delete({ id });
        res.json({ message: 'Antena eliminada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
