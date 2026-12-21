import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { corsOptions } from './config/cors';
import { errorHandler } from './middlewares/errorHandler';
import { verifySystemAccess } from './middlewares/verifySystemAccess';
import { getSystemAccessState } from './modules/shared/systemAccess.service';

import authRoutes from './modules/auth/auth.routes';
import oltsRoutes from './modules/olts/olts.routes';
import antenasRoutes from './modules/antenas/antenas.routes';
import marcasRoutes from './modules/marcas/marcas.routes';
import productsRoutes from './modules/products/products.routes';
import networksRoutes from './modules/networks/networks.routes';
import recibosRoutes from './modules/recibos/recibos.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import reportsRoutes from './modules/reports/reports.routes';
import usersRoutes from './modules/users/users.routes';
import yapeRoutes from './modules/yape/yape.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import mikrotikRoutes from './modules/mikrotik/mikrotik.routes';
import whatsappRoutes from './modules/whatsapp/whatsapp.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve uploaded product images
app.use('/storage', express.static(path.resolve(__dirname, '../public/storage')));

// Healthcheck & System Access Status
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/system-access', async (_req, res, next) => {
  try {
    res.json(await getSystemAccessState());
  } catch (err) {
    next(err);
  }
});

// Public & Protected API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', verifySystemAccess, dashboardRoutes);
app.use('/api/olts', verifySystemAccess, oltsRoutes);
app.use('/api/antenas', verifySystemAccess, antenasRoutes);
app.use('/api/marcas', verifySystemAccess, marcasRoutes);
app.use('/api/products', verifySystemAccess, productsRoutes);
app.use('/api/networks', verifySystemAccess, networksRoutes);
app.use('/api/recibos', verifySystemAccess, recibosRoutes);
app.use('/api/payments', verifySystemAccess, paymentsRoutes);
app.use('/api/reports', verifySystemAccess, reportsRoutes);
app.use('/api/admin', verifySystemAccess, usersRoutes);
app.use('/api/yape-notifications', yapeRoutes);
app.use('/api/mikrotik', verifySystemAccess, mikrotikRoutes);
app.use('/api/whatsapp', whatsappRoutes);

// Legacy alias for MacroDroid webhook: POST /api/yape-webhook
app.post('/api/yape-webhook', (req, res, next) => {
  req.url = '/webhook';
  yapeRoutes(req, res, next);
});

app.use(errorHandler);

export default app;
