import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { Not } from 'typeorm';
import { AppDataSource } from '../../config/data-source';
import { Product } from '../../database/entities/Product';
import { requireAuth, requirePermission } from '../../middlewares/auth';
import { AppError, ValidationError } from '../../middlewares/errorHandler';

const router = Router();
router.use(requireAuth);

const uploadDir = path.resolve(__dirname, '../../../public/storage/images/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const productSchema = z.object({
  name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres.'),
  modelo: z.string().trim().min(3, 'El modelo debe tener al menos 3 caracteres.'),
  mac: z.string().trim().min(8, 'Mínimo 8 caracteres.').nullable().optional().or(z.literal('')),
  ip: z.string().trim().min(7, 'Mínimo 7 caracteres.').nullable().optional().or(z.literal('')),
  pricebuy: z.coerce.number().min(0).nullable().optional(),
  pricesale: z.coerce.number().min(0).nullable().optional(),
  stock: z.coerce.number().min(0, 'El stock debe ser >= 0.'),
  marca_id: z.coerce.number().int().min(1, 'La marca es requerida.'),
});

async function processImage(file?: Express.Multer.File): Promise<string | null> {
  if (!file) return null;
  const filename = `product_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const targetPath = path.join(uploadDir, filename);
  await sharp(file.buffer).rotate().jpeg({ quality: 30 }).toFile(targetPath);
  const stats = fs.statSync(targetPath);
  if (stats.size > 1048576) {
    fs.unlinkSync(targetPath);
    throw new ValidationError({ image: ['La imagen excede el tamaño máximo permitido (1MB).'] });
  }
  return filename;
}

router.get('/', requirePermission('admin.products.index'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.per_page || 15);
    const search = String(req.query.search || '').trim();
    const searchmarca = String(req.query.searchmarca || '').trim();

    const qb = AppDataSource.getRepository(Product)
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
  } catch (err) {
    next(err);
  }
});

router.post('/', requirePermission('admin.products.create'), upload.single('image'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) throw parsed.error;

    const upperName = parsed.data.name.toUpperCase();
    const repo = AppDataSource.getRepository(Product);
    if (await repo.findOne({ where: { name: upperName } })) {
      throw new ValidationError({ name: ['El producto ya existe.'] });
    }

    const image = await processImage(req.file);
    const product = await repo.save(
      repo.create({
        name: upperName,
        modelo: parsed.data.modelo,
        mac: parsed.data.mac || null,
        ip: parsed.data.ip || null,
        pricebuy: parsed.data.pricebuy != null ? parsed.data.pricebuy.toFixed(2) : null,
        pricesale: parsed.data.pricesale != null ? parsed.data.pricesale.toFixed(2) : null,
        stock: parsed.data.stock.toFixed(2),
        marca_id: parsed.data.marca_id,
        image,
      })
    );
    res.status(201).json({ data: product, message: 'Producto registrado correctamente' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requirePermission('admin.products.edit'), upload.single('image'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) throw parsed.error;

    const repo = AppDataSource.getRepository(Product);
    const product = await repo.findOne({ where: { id } });
    if (!product) throw new AppError('Producto no encontrado.', 404);

    const upperName = parsed.data.name.toUpperCase();
    if (await repo.findOne({ where: { name: upperName, id: Not(id) } })) {
      throw new ValidationError({ name: ['El nombre del producto ya está en uso.'] });
    }

    if (req.file) {
      const newImage = await processImage(req.file);
      if (product.image && fs.existsSync(path.join(uploadDir, product.image))) {
        fs.unlinkSync(path.join(uploadDir, product.image));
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
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requirePermission('admin.products.delete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(Product);
    const product = await repo.findOne({ where: { id } });
    if (!product) throw new AppError('Producto no encontrado.', 404);
    if (product.image && fs.existsSync(path.join(uploadDir, product.image))) {
      fs.unlinkSync(path.join(uploadDir, product.image));
    }
    await repo.delete({ id });
    res.json({ message: 'Producto eliminado correctamente' });
  } catch (err) {
    next(err);
  }
});

export default router;
