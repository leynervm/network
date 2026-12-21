"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const dayjs_1 = __importDefault(require("dayjs"));
const data_source_1 = require("../../config/data-source");
const Network_1 = require("../../database/entities/Network");
const Client_1 = require("../../database/entities/Client");
const Recibo_1 = require("../../database/entities/Recibo");
const Payment_1 = require("../../database/entities/Payment");
const Olt_1 = require("../../database/entities/Olt");
const auth_1 = require("../../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
router.get('/stats', async (_req, res, next) => {
    try {
        const currentMonth = (0, dayjs_1.default)().format('YYYY-MM');
        const [totalClients, activeNetworks, suspendedNetworks, totalOlts, totalRecibos] = await Promise.all([
            data_source_1.AppDataSource.getRepository(Client_1.Client).count(),
            data_source_1.AppDataSource.getRepository(Network_1.Network).count({ where: { status: Network_1.Network.ACTIVO } }),
            data_source_1.AppDataSource.getRepository(Network_1.Network).count({ where: { status: Network_1.Network.SUSPENDIDO } }),
            data_source_1.AppDataSource.getRepository(Olt_1.Olt).count(),
            data_source_1.AppDataSource.getRepository(Recibo_1.Recibo).count({ where: { month: currentMonth } }),
        ]);
        const monthlyPayments = await data_source_1.AppDataSource.getRepository(Payment_1.Payment)
            .createQueryBuilder('p')
            .select('COALESCE(SUM(p.amount), 0)', 'total')
            .where('p.month = :month', { month: currentMonth })
            .getRawOne();
        res.json({
            total_clients: totalClients,
            active_networks: activeNetworks,
            suspended_networks: suspendedNetworks,
            total_olts: totalOlts,
            monthly_recibos: totalRecibos,
            monthly_income: Number(monthlyPayments?.total || 0).toFixed(2),
            current_month: currentMonth,
        });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
