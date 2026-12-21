"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const sharp_1 = __importDefault(require("sharp"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
const typeorm_1 = require("typeorm");
const data_source_1 = require("../../config/data-source");
const Product_1 = require("../../database/entities/Product");
const auth_1 = require("../../middlewares/auth");
const errorHandler_1 = require("../../middlewares/errorHandler");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const uploadDir = path_1.default.resolve(__dirname, '../../../public/storage/images/products');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
});
const productSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres.'),
    modelo: zod_1.z.string().trim().min(3, 'El modelo debe tener al menos 3 caracteres.'),
    mac: zod_1.z.string().trim().min(8, 'Mínimo 8 caracteres.').nullable().optional().or(zod_1.z.literal('')),
    ip: zod_1.z.string().trim().min(7, 'Mínimo 7 caracteres.').nullable().optional().or(zod_1.z.literal('')),
    pricebuy: zod_1.z.coerce.number().min(0).nullable().optional(),
    pricesale: zod_1.z.coerce.number().min(0).nullable().optional(),
    stock: zod_1.z.coerce.number().min(0, 'El stock debe ser >= 0.'),
    marca_id: zod_1.z.coerce.number().int().min(1, 'La marca es requerida.'),
});
async function processImage(file) {
    if (!file)
        return null;
    const filename = `product_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const targetPath = path_1.default.join(uploadDir, filename);
    await (0, sharp_1.default)(file.buffer).rotate().jpeg({ quality: 30 }).toFile(targetPath);
    const stats = fs_1.default.statSync(targetPath);
    if (stats.size > 1048576) {
        fs_1.default.unlinkSync(targetPath);
        throw new errorHandler_1.ValidationError({ image: ['La imagen excede el tamaño máximo permitido (1MB).'] });
    }
    return filename;
}
router.get('/', (0, auth_1.requirePermission)('admin.products.index'), async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const perPage = Number(req.query.per_page || 15);
        const search = String(req.query.search || '').trim();
        const searchmarca = String(req.query.searchmarca || '').trim();
        const qb = data_source_1.AppDataSource.getRepository(Product_1.Product)
            .createQueryBuilder('p')
            .leftJoinAndSelect('p.marca', 'marca')
            .orderBy('p.name', 'ASC');
        if (search) {
            qb.andWhere('LOWER(p.name) LIKE LOWER(:search)', { search: `%${search}%` });
        }
        if (searchmarca) {
            qb.andWhere('p.marca_id = :marcaId', { marcaId: Number(searchmarca) });
        }
        const [data, total] = await qb.skip((page - 1) * perPage).take(perPage).getManyAndCount();
        res.json({ data, total, current_page: page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) });
    }
    catch (err) {
        next(err);
    }
});
router.post('/', (0, auth_1.requirePermission)('admin.products.create'), upload.single('image'), async (req, res, next) => {
    try {
        const parsed = productSchema.safeParse(req.body);
        if (!parsed.success)
            throw parsed.error;
        const upperName = parsed.data.name.toUpperCase();
        const repo = data_source_1.AppDataSource.getRepository(Product_1.Product);
        if (await repo.findOne({ where: { name: upperName } })) {
            throw new errorHandler_1.ValidationError({ name: ['El producto ya existe.'] });
        }
        const image = await processImage(req.file);
        const product = await repo.save(repo.create({
            name: upperName,
            modelo: parsed.data.modelo,
            mac: parsed.data.mac || null,
            ip: parsed.data.ip || null,
            pricebuy: parsed.data.pricebuy != null ? parsed.data.pricebuy.toFixed(2) : null,
            pricesale: parsed.data.pricesale != null ? parsed.data.pricesale.toFixed(2) : null,
            stock: parsed.data.stock.toFixed(2),
            marca_id: parsed.data.marca_id,
            image,
        }));
        res.status(201).json({ data: product, message: 'Producto registrado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.requirePermission)('admin.products.edit'), upload.single('image'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const parsed = productSchema.safeParse(req.body);
        if (!parsed.success)
            throw parsed.error;
        const repo = data_source_1.AppDataSource.getRepository(Product_1.Product);
        const product = await repo.findOne({ where: { id } });
        if (!product)
            throw new errorHandler_1.AppError('Producto no encontrado.', 404);
        const upperName = parsed.data.name.toUpperCase();
        if (await repo.findOne({ where: { name: upperName, id: (0, typeorm_1.Not)(id) } })) {
            throw new errorHandler_1.ValidationError({ name: ['El nombre del producto ya está en uso.'] });
        }
        if (req.file) {
            const newImage = await processImage(req.file);
            if (product.image && fs_1.default.existsSync(path_1.default.join(uploadDir, product.image))) {
                fs_1.default.unlinkSync(path_1.default.join(uploadDir, product.image));
            }
            product.image = newImage;
        }
        product.name = upperName;
        product.modelo = parsed.data.modelo;
        product.mac = parsed.data.mac || null;
        product.ip = parsed.data.ip || null;
        product.pricebuy = parsed.data.pricebuy != null ? parsed.data.pricebuy.toFixed(2) : null;
        product.pricesale = parsed.data.pricesale != null ? parsed.data.pricesale.toFixed(2) : null;
        product.stock = parsed.data.stock.toFixed(2);
        product.marca_id = parsed.data.marca_id;
        await repo.save(product);
        res.json({ data: product, message: 'Producto actualizado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/:id', (0, auth_1.requirePermission)('admin.products.delete'), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const repo = data_source_1.AppDataSource.getRepository(Product_1.Product);
        const product = await repo.findOne({ where: { id } });
        if (!product)
            throw new errorHandler_1.AppError('Producto no encontrado.', 404);
        if (product.image && fs_1.default.existsSync(path_1.default.join(uploadDir, product.image))) {
            fs_1.default.unlinkSync(path_1.default.join(uploadDir, product.image));
        }
        await repo.delete({ id });
        res.json({ message: 'Producto eliminado correctamente' });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
