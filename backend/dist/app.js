"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const cors_2 = require("./config/cors");
const errorHandler_1 = require("./middlewares/errorHandler");
const verifySystemAccess_1 = require("./middlewares/verifySystemAccess");
const systemAccess_service_1 = require("./modules/shared/systemAccess.service");
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const olts_routes_1 = __importDefault(require("./modules/olts/olts.routes"));
const antenas_routes_1 = __importDefault(require("./modules/antenas/antenas.routes"));
const marcas_routes_1 = __importDefault(require("./modules/marcas/marcas.routes"));
const products_routes_1 = __importDefault(require("./modules/products/products.routes"));
const networks_routes_1 = __importDefault(require("./modules/networks/networks.routes"));
const recibos_routes_1 = __importDefault(require("./modules/recibos/recibos.routes"));
const payments_routes_1 = __importDefault(require("./modules/payments/payments.routes"));
const reports_routes_1 = __importDefault(require("./modules/reports/reports.routes"));
const users_routes_1 = __importDefault(require("./modules/users/users.routes"));
const yape_routes_1 = __importDefault(require("./modules/yape/yape.routes"));
const dashboard_routes_1 = __importDefault(require("./modules/dashboard/dashboard.routes"));
const mikrotik_routes_1 = __importDefault(require("./modules/mikrotik/mikrotik.routes"));
const whatsapp_routes_1 = __importDefault(require("./modules/whatsapp/whatsapp.routes"));
const app = (0, express_1.default)();
app.use((0, helmet_1.default)({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use((0, cors_1.default)(cors_2.corsOptions));
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, morgan_1.default)('dev'));
// Serve uploaded product images
app.use('/storage', express_1.default.static(path_1.default.resolve(__dirname, '../public/storage')));
// Healthcheck & System Access Status
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
app.get('/api/system-access', async (_req, res, next) => {
    try {
        res.json(await (0, systemAccess_service_1.getSystemAccessState)());
    }
    catch (err) {
        next(err);
    }
});
// Public & Protected API Routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/dashboard', verifySystemAccess_1.verifySystemAccess, dashboard_routes_1.default);
app.use('/api/olts', verifySystemAccess_1.verifySystemAccess, olts_routes_1.default);
app.use('/api/antenas', verifySystemAccess_1.verifySystemAccess, antenas_routes_1.default);
app.use('/api/marcas', verifySystemAccess_1.verifySystemAccess, marcas_routes_1.default);
app.use('/api/products', verifySystemAccess_1.verifySystemAccess, products_routes_1.default);
app.use('/api/networks', verifySystemAccess_1.verifySystemAccess, networks_routes_1.default);
app.use('/api/recibos', verifySystemAccess_1.verifySystemAccess, recibos_routes_1.default);
app.use('/api/payments', verifySystemAccess_1.verifySystemAccess, payments_routes_1.default);
app.use('/api/reports', verifySystemAccess_1.verifySystemAccess, reports_routes_1.default);
app.use('/api/admin', verifySystemAccess_1.verifySystemAccess, users_routes_1.default);
app.use('/api/yape-notifications', yape_routes_1.default);
app.use('/api/mikrotik', verifySystemAccess_1.verifySystemAccess, mikrotik_routes_1.default);
app.use('/api/whatsapp', whatsapp_routes_1.default);
// Legacy alias for MacroDroid webhook: POST /api/yape-webhook
app.post('/api/yape-webhook', (req, res, next) => {
    req.url = '/webhook';
    (0, yape_routes_1.default)(req, res, next);
});
app.use(errorHandler_1.errorHandler);
exports.default = app;
