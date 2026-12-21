"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const typeorm_1 = require("typeorm");
const data_source_1 = require("../../config/data-source");
const Marca_1 = require("../../database/entities/Marca");
const auth_1 = require("../../middlewares/auth");
const validateDto_1 = require("../../middlewares/validateDto");
const errorHandler_1 = require("../../middlewares/errorHandler");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const marcaDto = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(255),
});
router.get('/', (0, auth_1.requirePermission)('admin.marcas.index'), async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const perPage = Number(req.query.per_page || 15);
        const repo = data_source_1.AppDataSource.getRepository(Marca_1.Marca);
        const [data, total] = await repo.findAndCount({
            order: { name: 'ASC' },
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
        const data = await data_source_1.AppDataSource.getRepository(Marca_1.Marca).find({ order: { name: 'ASC' } });
        res.json({ data });
    }
    catch (err) {
        next(err);
    }
});
router.post('/', (0, auth_1.requirePermission)('admin.marcas.create'), (0, validateDto_1.validateDto)(marcaDto), async (req, res, next) => {
    try {
        const name = req.body.name.toUpperCase();
        const repo = data_source_1.AppDataSource.getRepository(Marca_1.Marca);
        const exists = await repo.findOne({ where: { name } });
        if (exists)
            throw new errorHandler_1.ValidationError({ name: ['La marca ya está registrada.'] });
        const marca = await repo.save(repo.create({ name }));
        res.status(201).json({ data: marca, message: 'Marca registrada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.requirePermission)('admin.marcas.edit'), (0, validateDto_1.validateDto)(marcaDto), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const name = req.body.name.toUpperCase();
        const repo = data_source_1.AppDataSource.getRepository(Marca_1.Marca);
        const marca = await repo.findOne({ where: { id } });
        if (!marca)
            throw new errorHandler_1.AppError('Marca no encontrada.', 404);
        const dup = await repo.findOne({ where: { name, id: (0, typeorm_1.Not)(id) } });
        if (dup)
            throw new errorHandler_1.ValidationError({ name: ['La marca ya está registrada.'] });
        marca.name = name;
        await repo.save(marca);
        res.json({ data: marca, message: 'Marca actualizada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/:id', (0, auth_1.requirePermission)('admin.marcas.delete'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const repo = data_source_1.AppDataSource.getRepository(Marca_1.Marca);
        const marca = await repo.findOne({ where: { id } });
        if (!marca)
            throw new errorHandler_1.AppError('Marca no encontrada.', 404);
        await repo.delete({ id });
        res.json({ message: 'Marca eliminada correctamente' });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
