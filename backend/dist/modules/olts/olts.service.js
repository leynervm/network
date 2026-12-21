"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OltsService = void 0;
const typeorm_1 = require("typeorm");
const data_source_1 = require("../../config/data-source");
const Olt_1 = require("../../database/entities/Olt");
const OltPort_1 = require("../../database/entities/OltPort");
const Spliter_1 = require("../../database/entities/Spliter");
const SpliterPort_1 = require("../../database/entities/SpliterPort");
const Boxnav_1 = require("../../database/entities/Boxnav");
const Portboxnav_1 = require("../../database/entities/Portboxnav");
const Network_1 = require("../../database/entities/Network");
const errorHandler_1 = require("../../middlewares/errorHandler");
class OltsService {
    oltRepo = data_source_1.AppDataSource.getRepository(Olt_1.Olt);
    oltPortRepo = data_source_1.AppDataSource.getRepository(OltPort_1.OltPort);
    spliterRepo = data_source_1.AppDataSource.getRepository(Spliter_1.Spliter);
    spliterPortRepo = data_source_1.AppDataSource.getRepository(SpliterPort_1.SpliterPort);
    boxnavRepo = data_source_1.AppDataSource.getRepository(Boxnav_1.Boxnav);
    portRepo = data_source_1.AppDataSource.getRepository(Portboxnav_1.Portboxnav);
    networkRepo = data_source_1.AppDataSource.getRepository(Network_1.Network);
    async listOlts(page = 1, perPage = 15) {
        const [data, total] = await this.oltRepo.findAndCount({
            relations: ['spliters'],
            order: { id: 'ASC' },
            skip: (page - 1) * perPage,
            take: perPage,
        });
        for (const olt of data) {
            olt.spliters = (olt.spliters || []).sort((a, b) => Number(a.id) - Number(b.id));
        }
        return {
            data,
            total,
            current_page: page,
            per_page: perPage,
            last_page: Math.max(1, Math.ceil(total / perPage)),
        };
    }
    async createOlt(name, outs) {
        const exists = await this.oltRepo.findOne({ where: { name } });
        if (exists) {
            throw new errorHandler_1.ValidationError({ name: ['El nombre de la OLT ya está registrado.'] });
        }
        const olt = this.oltRepo.create({ name, outs });
        return this.oltRepo.save(olt);
    }
    async updateOlt(id, name, outs) {
        const olt = await this.oltRepo.findOne({ where: { id }, relations: ['spliters'] });
        if (!olt)
            throw new errorHandler_1.AppError('OLT no encontrado.', 404);
        const dup = await this.oltRepo.findOne({ where: { name, id: (0, typeorm_1.Not)(id) } });
        if (dup) {
            throw new errorHandler_1.ValidationError({ name: ['El nombre de la OLT ya está en uso.'] });
        }
        if (outs < (olt.spliters?.length || 0)) {
            throw new errorHandler_1.AppError('N° de salidas de OLT es menor a la cantidad de spliters registrados.', 400);
        }
        olt.name = name;
        olt.outs = outs;
        return this.oltRepo.save(olt);
    }
    async deleteOlt(id) {
        const olt = await this.oltRepo.findOne({ where: { id } });
        if (!olt)
            throw new errorHandler_1.AppError('OLT no encontrado.', 404);
        await this.oltRepo.delete({ id });
    }
    async showOlt(id) {
        const olt = await this.oltRepo.findOne({
            where: { id },
            relations: ['ports', 'spliters', 'spliters.ports', 'spliters.boxnavs', 'spliters.boxnavs.portboxnavs'],
        });
        if (!olt)
            throw new errorHandler_1.AppError('OLT no encontrado.', 404);
        olt.spliters = (olt.spliters || []).sort((a, b) => Number(a.id) - Number(b.id));
        // Attach network + client info to occupied portboxnavs
        const portIds = [];
        for (const s of olt.spliters) {
            s.boxnavs = (s.boxnavs || []).sort((a, b) => Number(a.id) - Number(b.id));
            for (const b of s.boxnavs) {
                b.portboxnavs = (b.portboxnavs || []).sort((a, b2) => Number(a.id) - Number(b2.id));
                for (const p of b.portboxnavs) {
                    portIds.push(Number(p.id));
                }
            }
        }
        const networks = portIds.length
            ? await this.networkRepo
                .createQueryBuilder('n')
                .leftJoinAndSelect('n.client', 'client')
                .where('n.networkable_type = :type', { type: 'App\\Models\\Portboxnav' })
                .andWhere('n.networkable_id IN (:...ids)', { ids: portIds })
                .getMany()
            : [];
        const networkByPort = new Map();
        for (const n of networks) {
            if (n.networkable_id)
                networkByPort.set(Number(n.networkable_id), n);
        }
        for (const s of olt.spliters) {
            for (const b of s.boxnavs) {
                for (const p of b.portboxnavs) {
                    p.network = networkByPort.get(Number(p.id)) || null;
                }
            }
        }
        return olt;
    }
    async createSpliter(oltId, data) {
        const olt = await this.oltRepo.findOne({ where: { id: oltId }, relations: ['spliters'] });
        if (!olt)
            throw new errorHandler_1.AppError('OLT no encontrado.', 404);
        const existingCount = olt.spliters?.length || 0;
        if (olt.outs - existingCount <= 0) {
            throw new errorHandler_1.AppError('Se alcanzó el límite de puertos para registrar nuevo spliter.', 400);
        }
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const spliterRepo = manager.getRepository(Spliter_1.Spliter);
            if (data.allspliters) {
                const disponibles = olt.outs - existingCount;
                const created = [];
                for (let i = 0; i < disponibles; i++) {
                    let j = 1;
                    let code = String(j);
                    while (await spliterRepo.findOne({ where: { olt_id: oltId, code } })) {
                        j++;
                        code = String(j);
                    }
                    const s = await spliterRepo.save(spliterRepo.create({
                        olt_id: oltId,
                        name: `SPLITER ${code}`,
                        code,
                        outs: data.outs,
                    }));
                    created.push(s);
                }
                return created;
            }
            else {
                const nameExists = await spliterRepo.findOne({ where: { olt_id: oltId, name: data.name.trim() } });
                if (nameExists)
                    throw new errorHandler_1.ValidationError({ name: ['El nombre del spliter ya existe en esta OLT.'] });
                const codeExists = await spliterRepo.findOne({ where: { olt_id: oltId, code: data.code.trim() } });
                if (codeExists)
                    throw new errorHandler_1.ValidationError({ code: ['El código del spliter ya existe en esta OLT.'] });
                return spliterRepo.save(spliterRepo.create({
                    olt_id: oltId,
                    name: data.name.trim(),
                    code: data.code.trim(),
                    outs: data.outs,
                }));
            }
        });
    }
    async updateSpliter(id, data) {
        const spliter = await this.spliterRepo.findOne({ where: { id }, relations: ['boxnavs'] });
        if (!spliter)
            throw new errorHandler_1.AppError('Spliter no encontrado.', 404);
        if ((spliter.boxnavs?.length || 0) > data.outs) {
            throw new errorHandler_1.AppError('Cantidad de cajas nav registradas supera a la cantidad de salidas.', 400);
        }
        const dup = await this.spliterRepo.findOne({
            where: { olt_id: spliter.olt_id, name: data.name.trim(), id: (0, typeorm_1.Not)(id) },
        });
        if (dup)
            throw new errorHandler_1.ValidationError({ name: ['El nombre del spliter ya existe en esta OLT.'] });
        return data_source_1.AppDataSource.transaction(async (manager) => {
            spliter.name = data.name.trim();
            spliter.direccion = data.direccion ?? spliter.direccion;
            spliter.outs = data.outs;
            await manager.getRepository(Spliter_1.Spliter).save(spliter);
            const spliters = await manager.getRepository(Spliter_1.Spliter).find({
                where: { olt_id: spliter.olt_id },
                order: { id: 'ASC' },
            });
            const idx = spliters.findIndex((s) => Number(s.id) === Number(spliter.id));
            if (idx !== -1) {
                const portNumber = idx + 1;
                const oltPortRepo = manager.getRepository(OltPort_1.OltPort);
                let oltPort = await oltPortRepo.findOne({ where: { olt_id: spliter.olt_id, port_number: portNumber } });
                if (!oltPort) {
                    oltPort = oltPortRepo.create({ olt_id: spliter.olt_id, port_number: portNumber });
                }
                oltPort.alias = spliter.name;
                oltPort.direccion = spliter.direccion;
                await oltPortRepo.save(oltPort);
            }
            return spliter;
        });
    }
    async deleteSpliter(id) {
        const spliter = await this.spliterRepo.findOne({ where: { id } });
        if (!spliter)
            throw new errorHandler_1.AppError('Spliter no encontrado.', 404);
        await data_source_1.AppDataSource.transaction(async (manager) => {
            const spliters = await manager.getRepository(Spliter_1.Spliter).find({
                where: { olt_id: spliter.olt_id },
                order: { id: 'ASC' },
            });
            const idx = spliters.findIndex((s) => Number(s.id) === Number(spliter.id));
            if (idx !== -1) {
                await manager.getRepository(OltPort_1.OltPort).delete({
                    olt_id: spliter.olt_id,
                    port_number: idx + 1,
                });
            }
            await manager.getRepository(Spliter_1.Spliter).delete({ id });
        });
    }
    async createBoxnav(spliterId, data) {
        const spliter = await this.spliterRepo.findOne({ where: { id: spliterId }, relations: ['boxnavs'] });
        if (!spliter)
            throw new errorHandler_1.AppError('Spliter no encontrado.', 404);
        if ((spliter.boxnavs?.length || 0) >= spliter.outs) {
            throw new errorHandler_1.AppError('Límite de puertos de CAJA NAP alcanzado.', 400);
        }
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const boxRepo = manager.getRepository(Boxnav_1.Boxnav);
            const portRepo = manager.getRepository(Portboxnav_1.Portboxnav);
            const spPortRepo = manager.getRepository(SpliterPort_1.SpliterPort);
            const upsertSpliterPort = async (portNumber, alias, direccion) => {
                let spPort = await spPortRepo.findOne({ where: { spliter_id: spliterId, port_number: portNumber } });
                if (!spPort)
                    spPort = spPortRepo.create({ spliter_id: spliterId, port_number: portNumber });
                spPort.alias = alias;
                spPort.direccion = direccion;
                await spPortRepo.save(spPort);
            };
            if (data.allports) {
                const created = [];
                for (let p = 1; p <= spliter.outs; p++) {
                    const exists = await boxRepo.findOne({ where: { spliter_id: spliterId, splitter_port: p } });
                    if (exists)
                        continue;
                    let j = 1;
                    let code = `${spliter.code.trim()}-${p}`;
                    while (await boxRepo.findOne({ where: { spliter_id: spliterId, code } })) {
                        code = `${spliter.code.trim()}-${p}-${j}`;
                        j++;
                    }
                    const box = await boxRepo.save(boxRepo.create({
                        spliter_id: spliterId,
                        name: `NAP ${code}`,
                        code,
                        outs: data.outs,
                        splitter_port: p,
                        status: Boxnav_1.Boxnav.DISPONIBLE,
                    }));
                    await upsertSpliterPort(p, box.name, box.direccion);
                    const ports = [];
                    for (let k = 0; k < box.outs; k++) {
                        ports.push(portRepo.create({ boxnav_id: box.id, code: `PORT-${k + 1}`, status: Portboxnav_1.Portboxnav.DISPONIBLE }));
                    }
                    await portRepo.save(ports);
                    created.push(box);
                }
                return created;
            }
            else {
                let portToUse = null;
                if (data.selectedPort !== null && data.selectedPort !== undefined) {
                    portToUse = Number(data.selectedPort) + 1;
                }
                else {
                    for (let p = 1; p <= spliter.outs; p++) {
                        const exists = await boxRepo.findOne({ where: { spliter_id: spliterId, splitter_port: p } });
                        if (!exists) {
                            portToUse = p;
                            break;
                        }
                    }
                }
                if (portToUse === null) {
                    throw new errorHandler_1.AppError('Límite de puertos de CAJA NAP alcanzado.', 400);
                }
                const occupied = await boxRepo.findOne({ where: { spliter_id: spliterId, splitter_port: portToUse } });
                if (occupied) {
                    throw new errorHandler_1.AppError('El puerto seleccionado ya tiene una CAJA NAP vinculada.', 400);
                }
                const boxName = data.name?.trim() || `NAP ${data.code.trim()}`;
                const box = await boxRepo.save(boxRepo.create({
                    spliter_id: spliterId,
                    name: boxName,
                    code: data.code.trim(),
                    outs: data.outs,
                    splitter_port: portToUse,
                    status: Boxnav_1.Boxnav.DISPONIBLE,
                }));
                await upsertSpliterPort(portToUse, box.name, box.direccion);
                const ports = [];
                for (let k = 0; k < box.outs; k++) {
                    ports.push(portRepo.create({ boxnav_id: box.id, code: `PORT-${k + 1}`, status: Portboxnav_1.Portboxnav.DISPONIBLE }));
                }
                await portRepo.save(ports);
                return box;
            }
        });
    }
    async updateBoxnav(id, data) {
        const box = await this.boxnavRepo.findOne({ where: { id }, relations: ['portboxnavs'] });
        if (!box)
            throw new errorHandler_1.AppError('Caja NAP no encontrada.', 404);
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const boxRepo = manager.getRepository(Boxnav_1.Boxnav);
            const portRepo = manager.getRepository(Portboxnav_1.Portboxnav);
            const spPortRepo = manager.getRepository(SpliterPort_1.SpliterPort);
            const currentPorts = box.portboxnavs || [];
            if (data.outs < currentPorts.length) {
                const toRemove = currentPorts.length - data.outs;
                const sortedDesc = [...currentPorts].sort((a, b) => Number(b.id) - Number(a.id));
                let removed = 0;
                for (const p of sortedDesc) {
                    if (removed >= toRemove)
                        break;
                    const hasNet = await manager.getRepository(Network_1.Network).findOne({
                        where: { networkable_type: 'App\\Models\\Portboxnav', networkable_id: Number(p.id) },
                    });
                    if (!hasNet) {
                        await portRepo.delete({ id: p.id });
                        removed++;
                    }
                }
            }
            box.name = data.name.trim();
            box.code = data.code.trim();
            box.outs = data.outs;
            await boxRepo.save(box);
            if (box.spliter_id && box.splitter_port) {
                let spPort = await spPortRepo.findOne({
                    where: { spliter_id: box.spliter_id, port_number: box.splitter_port },
                });
                if (!spPort) {
                    spPort = spPortRepo.create({ spliter_id: box.spliter_id, port_number: box.splitter_port });
                }
                spPort.alias = box.name;
                spPort.direccion = box.direccion;
                await spPortRepo.save(spPort);
            }
            return box;
        });
    }
    async deleteBoxnav(id) {
        const box = await this.boxnavRepo.findOne({ where: { id } });
        if (!box)
            throw new errorHandler_1.AppError('Caja NAP no encontrada.', 404);
        await data_source_1.AppDataSource.transaction(async (manager) => {
            if (box.spliter_id && box.splitter_port) {
                await manager.getRepository(SpliterPort_1.SpliterPort).delete({
                    spliter_id: box.spliter_id,
                    port_number: box.splitter_port,
                });
            }
            await manager.getRepository(Boxnav_1.Boxnav).delete({ id });
        });
    }
    async addPortToBoxnav(boxnavId, code) {
        const box = await this.boxnavRepo.findOne({ where: { id: boxnavId } });
        if (!box)
            throw new errorHandler_1.AppError('Caja NAP no encontrada.', 404);
        const exists = await this.portRepo.findOne({ where: { boxnav_id: boxnavId, code: code.trim() } });
        if (exists) {
            throw new errorHandler_1.ValidationError({ code: ['Este código de puerto ya existe en la caja NAP.'] });
        }
        return this.portRepo.save(this.portRepo.create({
            boxnav_id: boxnavId,
            code: code.trim(),
            status: Portboxnav_1.Portboxnav.DISPONIBLE,
        }));
    }
    async deletePortboxnav(id) {
        const port = await this.portRepo.findOne({ where: { id } });
        if (!port)
            throw new errorHandler_1.AppError('Puerto no encontrado.', 404);
        const hasNetwork = await this.networkRepo.findOne({
            where: { networkable_type: 'App\\Models\\Portboxnav', networkable_id: id },
        });
        if (hasNetwork) {
            throw new errorHandler_1.AppError('El puerto de la caja NAP está vinculado a un cliente.', 400);
        }
        await this.portRepo.delete({ id });
    }
    async savePortDetails(data) {
        if (data.portType === 'olt') {
            let port = await this.oltPortRepo.findOne({
                where: { olt_id: data.editingId, port_number: data.editingNumber },
            });
            if (!port) {
                port = this.oltPortRepo.create({ olt_id: data.editingId, port_number: data.editingNumber });
            }
            port.alias = data.editingAlias ?? null;
            port.direccion = data.editingDireccion ?? null;
            return this.oltPortRepo.save(port);
        }
        if (data.portType === 'spliter') {
            let port = await this.spliterPortRepo.findOne({
                where: { spliter_id: data.editingId, port_number: data.editingNumber },
            });
            if (!port) {
                port = this.spliterPortRepo.create({ spliter_id: data.editingId, port_number: data.editingNumber });
            }
            port.alias = data.editingAlias ?? null;
            port.direccion = data.editingDireccion ?? null;
            return this.spliterPortRepo.save(port);
        }
        const portbox = await this.portRepo.findOne({
            where: { id: data.editingId },
            relations: ['boxnav'],
        });
        if (!portbox)
            throw new errorHandler_1.AppError('Puerto NAP no encontrado.', 404);
        portbox.alias = data.editingAlias ?? null;
        portbox.direccion = data.editingDireccion ?? null;
        await this.portRepo.save(portbox);
        if (portbox.boxnav?.spliter_id && portbox.boxnav?.splitter_port) {
            let spPort = await this.spliterPortRepo.findOne({
                where: {
                    spliter_id: portbox.boxnav.spliter_id,
                    port_number: portbox.boxnav.splitter_port,
                },
            });
            if (!spPort) {
                spPort = this.spliterPortRepo.create({
                    spliter_id: portbox.boxnav.spliter_id,
                    port_number: portbox.boxnav.splitter_port,
                });
            }
            spPort.alias = data.editingAlias ?? null;
            spPort.direccion = data.editingDireccion ?? null;
            await this.spliterPortRepo.save(spPort);
        }
        return portbox;
    }
}
exports.OltsService = OltsService;
