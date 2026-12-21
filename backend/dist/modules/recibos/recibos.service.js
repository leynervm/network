"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecibosService = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const exceljs_1 = __importDefault(require("exceljs"));
const data_source_1 = require("../../config/data-source");
const Recibo_1 = require("../../database/entities/Recibo");
const Network_1 = require("../../database/entities/Network");
const Seriepago_1 = require("../../database/entities/Seriepago");
const Formapay_1 = require("../../database/entities/Formapay");
const Payment_1 = require("../../database/entities/Payment");
const Ubigeo_1 = require("../../database/entities/Ubigeo");
const User_1 = require("../../database/entities/User");
const errorHandler_1 = require("../../middlewares/errorHandler");
const date_helper_1 = require("../shared/date.helper");
const mikrotik_service_1 = require("../mikrotik/mikrotik.service");
const reciboTicketPdf_1 = require("./reciboTicketPdf");
const reciboExportPdf_1 = require("./reciboExportPdf");
const mikrotikService = new mikrotik_service_1.MikrotikService();
class RecibosService {
    reciboRepo = data_source_1.AppDataSource.getRepository(Recibo_1.Recibo);
    networkRepo = data_source_1.AppDataSource.getRepository(Network_1.Network);
    serieRepo = data_source_1.AppDataSource.getRepository(Seriepago_1.Seriepago);
    formapayRepo = data_source_1.AppDataSource.getRepository(Formapay_1.Formapay);
    paymentRepo = data_source_1.AppDataSource.getRepository(Payment_1.Payment);
    ubigeoRepo = data_source_1.AppDataSource.getRepository(Ubigeo_1.Ubigeo);
    userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
    buildQuery(filters) {
        const qb = this.reciboRepo
            .createQueryBuilder("r")
            .leftJoinAndSelect("r.client", "client")
            .leftJoinAndSelect("r.seriepago", "seriepago")
            .innerJoinAndSelect("r.network", "network")
            .leftJoinAndSelect("network.ubigeo", "ubigeo")
            .leftJoinAndSelect("network.user", "user")
            .orderBy("r.date", "DESC")
            .addOrderBy("r.month", "DESC");
        if (filters.network_id) {
            qb.andWhere("r.network_id = :netId", {
                netId: Number(filters.network_id),
            });
        }
        if (filters.searchuser && filters.searchuser.trim() !== "") {
            qb.andWhere("network.user_id = :userId", {
                userId: Number(filters.searchuser),
            });
        }
        if (filters.searchtype && filters.searchtype.trim() !== "") {
            qb.andWhere("network.type = :type", {
                type: filters.searchtype.trim(),
            });
        }
        if (filters.searchlocation && filters.searchlocation.trim() !== "") {
            qb.andWhere("network.ubigeo_id = :ubigeoId", {
                ubigeoId: Number(filters.searchlocation),
            });
        }
        if (filters.search && filters.search.trim() !== "") {
            qb.andWhere("LOWER(r.seriecompleta) LIKE LOWER(:s)", {
                s: `%${filters.search.trim()}%`,
            });
        }
        if (filters.searchmonth && filters.searchmonth.trim() !== "") {
            qb.andWhere("r.month = :month", {
                month: filters.searchmonth.trim(),
            });
        }
        if (filters.searchstatus === "PAGADO") {
            qb.andWhere(`EXISTS (SELECT 1 FROM payments p WHERE p.paymentable_type = :payType AND p.paymentable_id = r.id)`, { payType: "App\\Models\\Recibo" });
        }
        else if (filters.searchstatus === "PENDIENTE") {
            qb.andWhere(`NOT EXISTS (SELECT 1 FROM payments p WHERE p.paymentable_type = :payType AND p.paymentable_id = r.id)`, { payType: "App\\Models\\Recibo" });
        }
        return qb;
    }
    async attachPayments(recibos) {
        if (!recibos.length)
            return recibos;
        const ids = recibos.map((r) => Number(r.id));
        const payments = await this.paymentRepo
            .createQueryBuilder("p")
            .leftJoinAndSelect("p.formapay", "formapay")
            .where("p.paymentable_type = :type", {
            type: "App\\Models\\Recibo",
        })
            .andWhere("p.paymentable_id IN (:...ids)", { ids })
            .getMany();
        const payMap = new Map(payments.map((p) => [Number(p.paymentable_id), p]));
        for (const r of recibos) {
            r.payment =
                payMap.get(Number(r.id)) || null;
        }
        return recibos;
    }
    async list(filters, page = 1, perPage = 15) {
        const qb = this.buildQuery(filters);
        const [data, total] = await qb
            .skip((page - 1) * perPage)
            .take(perPage)
            .getManyAndCount();
        await this.attachPayments(data);
        return {
            data,
            total,
            current_page: page,
            per_page: perPage,
            last_page: Math.max(1, Math.ceil(total / perPage)),
        };
    }
    async getMeta() {
        const ubigeoRows = await this.networkRepo
            .createQueryBuilder("n")
            .select("DISTINCT n.ubigeo_id", "ubigeo_id")
            .where("n.ubigeo_id IS NOT NULL")
            .getRawMany();
        const ubigeoIds = ubigeoRows
            .map((r) => Number(r.ubigeo_id))
            .filter(Boolean);
        const locations = ubigeoIds.length
            ? await this.ubigeoRepo
                .createQueryBuilder("u")
                .where("u.id IN (:...ids)", { ids: ubigeoIds })
                .orderBy("u.distrito", "ASC")
                .getMany()
            : [];
        const users = await this.userRepo
            .createQueryBuilder("u")
            .innerJoin("u.networks", "n")
            .select(["u.id", "u.name"])
            .groupBy("u.id")
            .orderBy("u.name", "ASC")
            .getMany();
        const seriepagos = await this.serieRepo.find({ order: { id: "ASC" } });
        const formapays = await this.formapayRepo.find({
            order: { id: "ASC" },
        });
        return {
            locations: locations.map((u) => ({
                id: u.id,
                distrito: u.distrito,
            })),
            users,
            seriepagos,
            formapays,
        };
    }
    async getBulkDirecciones(params) {
        const qb = this.networkRepo
            .createQueryBuilder("n")
            .select("DISTINCT n.direccion", "direccion")
            .where("n.direccion IS NOT NULL AND TRIM(n.direccion) <> ''")
            .orderBy("n.direccion", "ASC");
        if (params.searchuser) {
            qb.andWhere("n.user_id = :userId", { userId: params.searchuser });
        }
        if (params.type && params.type.trim().toUpperCase() !== "TODOS") {
            qb.andWhere("n.type = :type", { type: params.type.trim() });
        }
        if (params.ubigeo_id) {
            qb.andWhere("n.ubigeo_id = :ubigeoId", { ubigeoId: params.ubigeo_id });
        }
        const rows = await qb.getRawMany();
        return rows.map((r) => r.direccion);
    }
    async createBulk(body) {
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const netRepo = manager.getRepository(Network_1.Network);
            const recRepo = manager.getRepository(Recibo_1.Recibo);
            const serRepo = manager.getRepository(Seriepago_1.Seriepago);
            const qb = netRepo
                .createQueryBuilder("n")
                .where("n.status = :status", { status: Network_1.Network.ACTIVO })
                .andWhere("n.user_id = :userId", { userId: body.searchuser })
                .andWhere(`NOT EXISTS (SELECT 1 FROM recibos r WHERE r.network_id = n.id AND r.month = :month)`, { month: body.month });
            if (body.type.trim().toUpperCase() !== "TODOS") {
                qb.andWhere("n.type = :type", { type: body.type });
            }
            if (body.ubigeo_id) {
                qb.andWhere("n.ubigeo_id = :ubigeoId", {
                    ubigeoId: body.ubigeo_id,
                });
            }
            if (body.direccion && body.direccion.trim() !== "") {
                qb.andWhere("n.direccion = :direccion", {
                    direccion: body.direccion.trim(),
                });
            }
            const networks = await qb.getMany();
            if (networks.length === 0) {
                throw new errorHandler_1.AppError("No existen clientes de internet para generar recibos del mes seleccionado.", 404);
            }
            const seriepago = await serRepo.findOne({
                where: { id: body.seriepago_id },
            });
            if (!seriepago)
                throw new errorHandler_1.AppError("Serie de pago no encontrada.", 404);
            const vencimiento = (0, dayjs_1.default)(`${body.month}-01`)
                .endOf("month")
                .format("YYYY-MM-DD");
            const created = [];
            for (const item of networks) {
                let amount = Number(item.price);
                const itemMonth = (0, dayjs_1.default)(item.date).format("YYYY-MM");
                if (itemMonth === body.month && (0, dayjs_1.default)(item.date).date() !== 1) {
                    amount = (0, date_helper_1.amountDays)(item.date, new Date(), amount);
                }
                seriepago.contador = seriepago.contador + 1;
                const seriecompleta = `${seriepago.serie}-${seriepago.contador}`;
                const recibo = await recRepo.save(recRepo.create({
                    date: new Date(),
                    vencimiento,
                    month: body.month,
                    amount: amount.toFixed(2),
                    seriecompleta,
                    descuento: "0.00",
                    total: amount.toFixed(2),
                    status: "0",
                    seriepago_id: seriepago.id,
                    client_id: item.client_id,
                    network_id: item.id,
                }));
                item.status = Network_1.Network.SUSPENDIDO;
                await netRepo.save(item);
                await mikrotikService
                    .suspendPppoe(item)
                    .catch((e) => console.warn("[MikroTik]", e.message));
                created.push(recibo);
            }
            await serRepo.save(seriepago);
            return created;
        });
    }
    async createSingle(body) {
        const existsMonth = await this.reciboRepo.findOne({
            where: { network_id: body.network_id, month: body.month },
        });
        if (existsMonth) {
            throw new errorHandler_1.ValidationError({
                month: ["Ya existe un recibo generado para este mes."],
            });
        }
        const existsSerie = await this.reciboRepo.findOne({
            where: { seriecompleta: body.seriecompleta },
        });
        if (existsSerie) {
            throw new errorHandler_1.ValidationError({
                seriecompleta: ["La serie completa ya existe."],
            });
        }
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const network = await manager
                .getRepository(Network_1.Network)
                .findOne({ where: { id: body.network_id } });
            if (!network)
                throw new errorHandler_1.AppError("Servicio no encontrado.", 404);
            const seriepago = await manager
                .getRepository(Seriepago_1.Seriepago)
                .findOne({ where: { id: body.seriepago_id } });
            if (!seriepago)
                throw new errorHandler_1.AppError("Serie de pago no encontrada.", 404);
            const recibo = await manager.getRepository(Recibo_1.Recibo).save(manager.getRepository(Recibo_1.Recibo).create({
                date: new Date(),
                vencimiento: (0, dayjs_1.default)(`${body.month}-01`)
                    .endOf("month")
                    .format("YYYY-MM-DD"),
                month: body.month,
                amount: Number(body.amount).toFixed(2),
                seriecompleta: body.seriecompleta,
                descuento: "0.00",
                total: Number(body.amount).toFixed(2),
                status: "0",
                seriepago_id: seriepago.id,
                client_id: network.client_id,
                network_id: network.id,
            }));
            seriepago.contador = seriepago.contador + 1;
            await manager.getRepository(Seriepago_1.Seriepago).save(seriepago);
            network.status = Network_1.Network.SUSPENDIDO;
            await manager.getRepository(Network_1.Network).save(network);
            await mikrotikService
                .suspendPppoe(network)
                .catch((e) => console.warn("[MikroTik]", e.message));
            return recibo;
        });
    }
    async pay(reciboId, body) {
        const code = body.codetransferencia && body.codetransferencia.trim() !== ""
            ? body.codetransferencia.trim().toUpperCase()
            : null;
        if (code) {
            const dup = await this.paymentRepo.findOne({
                where: { codetransferencia: code },
            });
            if (dup) {
                throw new errorHandler_1.ValidationError({
                    codetransferencia: [
                        "El código de transferencia ya fue registrado.",
                    ],
                });
            }
        }
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const recRepo = manager.getRepository(Recibo_1.Recibo);
            const payRepo = manager.getRepository(Payment_1.Payment);
            const netRepo = manager.getRepository(Network_1.Network);
            const recibo = await recRepo.findOne({
                where: { id: reciboId },
                relations: ["network"],
            });
            if (!recibo)
                throw new errorHandler_1.AppError("Recibo no encontrado.", 404);
            const existingPay = await payRepo.findOne({
                where: {
                    paymentable_type: "App\\Models\\Recibo",
                    paymentable_id: reciboId,
                },
            });
            if (existingPay)
                throw new errorHandler_1.AppError("Este recibo ya fue pagado.", 400);
            const total = Math.max(0, Number(recibo.amount) - Number(body.descuento || 0));
            await payRepo.save(payRepo.create({
                date: new Date(),
                month: recibo.month,
                amount: total.toFixed(2),
                codetransferencia: code,
                detalle: body.detalle || null,
                formapay_id: body.formapay_id,
                paymentable_id: reciboId,
                paymentable_type: "App\\Models\\Recibo",
            }));
            recibo.descuento = Number(body.descuento || 0).toFixed(2);
            recibo.total = total.toFixed(2);
            await recRepo.save(recibo);
            if (recibo.network) {
                recibo.network.status = Network_1.Network.ACTIVO;
                await netRepo.save(recibo.network);
                await mikrotikService
                    .reconnectPppoe(recibo.network)
                    .catch((e) => console.warn("[MikroTik]", e.message));
            }
            return recibo;
        });
    }
    async deletePayment(reciboId) {
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const recRepo = manager.getRepository(Recibo_1.Recibo);
            const payRepo = manager.getRepository(Payment_1.Payment);
            const netRepo = manager.getRepository(Network_1.Network);
            const recibo = await recRepo.findOne({
                where: { id: reciboId },
                relations: ["network"],
            });
            if (!recibo)
                throw new errorHandler_1.AppError("Recibo no encontrado.", 404);
            await payRepo.delete({
                paymentable_type: "App\\Models\\Recibo",
                paymentable_id: reciboId,
            });
            recibo.descuento = "0.00";
            recibo.total = recibo.amount;
            await recRepo.save(recibo);
            if (recibo.network) {
                recibo.network.status = Network_1.Network.SUSPENDIDO;
                await netRepo.save(recibo.network);
                await mikrotikService
                    .suspendPppoe(recibo.network)
                    .catch((e) => console.warn("[MikroTik]", e.message));
            }
        });
    }
    async deleteRecibo(reciboId) {
        return data_source_1.AppDataSource.transaction(async (manager) => {
            await manager.getRepository(Payment_1.Payment).delete({
                paymentable_type: "App\\Models\\Recibo",
                paymentable_id: reciboId,
            });
            await manager.getRepository(Recibo_1.Recibo).delete({ id: reciboId });
        });
    }
    async printTicketPdf(reciboId) {
        const recibo = await this.reciboRepo.findOne({
            where: { id: reciboId },
            relations: ["client", "network", "seriepago"],
        });
        if (!recibo)
            throw new errorHandler_1.AppError("Recibo no encontrado.", 404);
        const payment = await this.paymentRepo.findOne({
            where: {
                paymentable_type: "App\\Models\\Recibo",
                paymentable_id: reciboId,
            },
            relations: ["formapay"],
        });
        return (0, reciboTicketPdf_1.renderReciboTicketPdf)(recibo, payment);
    }
    async exportExcel(filters) {
        const rows = await this.buildQuery(filters).getMany();
        await this.attachPayments(rows);
        const workbook = new exceljs_1.default.Workbook();
        const sheet = workbook.addWorksheet("Recibos");
        sheet.columns = [
            { header: "SERIE", key: "serie", width: 16 },
            { header: "MES", key: "month", width: 12 },
            { header: "CLIENTE", key: "client", width: 32 },
            { header: "DOCUMENTO", key: "document", width: 14 },
            { header: "MONTO", key: "amount", width: 12 },
            { header: "DESCUENTO", key: "descuento", width: 12 },
            { header: "TOTAL", key: "total", width: 12 },
            { header: "ESTADO", key: "status", width: 14 },
            { header: "VENCIMIENTO", key: "vencimiento", width: 14 },
        ];
        for (const r of rows) {
            sheet.addRow({
                serie: r.seriecompleta,
                month: r.month,
                client: r.client?.name || "",
                document: r.client?.document || "",
                amount: Number(r.amount),
                descuento: Number(r.descuento),
                total: Number(r.total),
                status: r.payment ? "PAGADO" : "PENDIENTE",
                vencimiento: r.vencimiento,
            });
        }
        const buf = await workbook.xlsx.writeBuffer();
        return Buffer.from(buf);
    }
    async exportPdf(filters) {
        const rows = await this.buildQuery(filters).getMany();
        await this.attachPayments(rows);
        return (0, reciboExportPdf_1.renderRecibosExportPdf)(rows);
    }
}
exports.RecibosService = RecibosService;
