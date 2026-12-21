import { Not, SelectQueryBuilder } from 'typeorm';
import ExcelJS from 'exceljs';
import { AppDataSource } from '../../config/data-source';
import { Network } from '../../database/entities/Network';
import { Client } from '../../database/entities/Client';
import { Ubigeo } from '../../database/entities/Ubigeo';
import { Portboxnav } from '../../database/entities/Portboxnav';
import { Antena } from '../../database/entities/Antena';
import { Olt } from '../../database/entities/Olt';
import { User } from '../../database/entities/User';
import { Equipo } from '../../database/entities/Equipo';
import { AppError, ValidationError } from '../../middlewares/errorHandler';
import { validarFibra, formatDate } from '../shared/date.helper';
import { MikrotikService } from '../mikrotik/mikrotik.service';
import { renderNetworksExportPdf } from './networkExportPdf';

const mikrotikService = new MikrotikService();

export interface NetworkFilters {
  search?: string;
  searchtype?: string;
  searchstatus?: string;
  searchlocation?: string;
  searchdireccion?: string;
  searchuser?: string;
  searchcode?: string;
}

export class NetworksService {
  private networkRepo = AppDataSource.getRepository(Network);
  private clientRepo = AppDataSource.getRepository(Client);
  private ubigeoRepo = AppDataSource.getRepository(Ubigeo);
  private portRepo = AppDataSource.getRepository(Portboxnav);
  private antenaRepo = AppDataSource.getRepository(Antena);
  private oltRepo = AppDataSource.getRepository(Olt);
  private userRepo = AppDataSource.getRepository(User);
  private equipoRepo = AppDataSource.getRepository(Equipo);

  private applyFilters(
    qb: SelectQueryBuilder<Network>,
    filters: NetworkFilters,
    includeDireccion = true
  ) {
    if (filters.searchuser && filters.searchuser.trim() !== '') {
      qb.andWhere('n.user_id = :userId', { userId: Number(filters.searchuser) });
    }
    if (filters.search && filters.search.trim() !== '') {
      const s = `%${filters.search.trim()}%`;
      qb.andWhere('(client.document LIKE :s OR LOWER(client.name) LIKE LOWER(:s))', { s });
    }
    if (filters.searchtype && filters.searchtype.trim() !== '') {
      qb.andWhere('n.type = :type', { type: filters.searchtype.trim() });
    }
    if (filters.searchstatus && filters.searchstatus.trim() !== '') {
      qb.andWhere('n.status = :status', { status: filters.searchstatus.trim() });
    }
    if (filters.searchlocation && filters.searchlocation.trim() !== '') {
      qb.andWhere('n.ubigeo_id = :ubigeoId', { ubigeoId: Number(filters.searchlocation) });
    }
    if (includeDireccion && filters.searchdireccion && filters.searchdireccion.trim() !== '') {
      qb.andWhere('n.direccion = :direccion', { direccion: filters.searchdireccion.trim() });
    }
    if (filters.searchcode && filters.searchcode.trim() !== '') {
      qb.andWhere('LOWER(n.codigo_slp) LIKE LOWER(:slp)', { slp: `%${filters.searchcode.trim()}%` });
    }
    return qb;
  }

  private buildQuery(filters: NetworkFilters) {
    const qb = this.networkRepo
      .createQueryBuilder('n')
      .leftJoinAndSelect('n.client', 'client')
      .leftJoinAndSelect('n.ubigeo', 'ubigeo')
      .leftJoinAndSelect('n.user', 'user')
      .orderBy('n.date', 'DESC');

    return this.applyFilters(qb, filters, true);
  }

  async getFilteredDirecciones(filters: NetworkFilters = {}): Promise<string[]> {
    const qb = this.networkRepo
      .createQueryBuilder('n')
      .leftJoin('n.client', 'client')
      .select('DISTINCT n.direccion', 'direccion')
      .where("n.direccion IS NOT NULL AND TRIM(n.direccion) <> ''")
      .orderBy('n.direccion', 'ASC');

    this.applyFilters(qb, filters, false);

    const rows = await qb.getRawMany<{ direccion: string }>();
    return rows.map((r) => r.direccion);
  }

  private async attachNetworkables(networks: Network[]) {
    const portIds = networks
      .filter((n) => n.networkable_type === 'App\\Models\\Portboxnav' && n.networkable_id)
      .map((n) => Number(n.networkable_id));
    const antenaIds = networks
      .filter((n) => n.networkable_type === 'App\\Models\\Antena' && n.networkable_id)
      .map((n) => Number(n.networkable_id));

    const ports = portIds.length
      ? await this.portRepo.find({
          where: portIds.map((id) => ({ id })),
          relations: ['boxnav', 'boxnav.spliter', 'boxnav.spliter.olt'],
        })
      : [];
    const antenas = antenaIds.length
      ? await this.antenaRepo.find({ where: antenaIds.map((id) => ({ id })) })
      : [];

    const portMap = new Map(ports.map((p) => [Number(p.id), p]));
    const antenaMap = new Map(antenas.map((a) => [Number(a.id), a]));

    for (const n of networks) {
      const rec = n as Network & { networkable?: unknown };
      if (n.networkable_type === 'App\\Models\\Portboxnav' && n.networkable_id) {
        rec.networkable = portMap.get(Number(n.networkable_id)) || null;
      } else if (n.networkable_type === 'App\\Models\\Antena' && n.networkable_id) {
        rec.networkable = antenaMap.get(Number(n.networkable_id)) || null;
      } else {
        rec.networkable = null;
      }
    }
    return networks;
  }

  async list(filters: NetworkFilters, page = 1, perPage = 15) {
    const qb = this.buildQuery(filters);
    const [[data, total], direcciones] = await Promise.all([
      qb.skip((page - 1) * perPage).take(perPage).getManyAndCount(),
      this.getFilteredDirecciones(filters),
    ]);
    await this.attachNetworkables(data);
    return {
      data,
      total,
      current_page: page,
      per_page: perPage,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      direcciones,
    };
  }

  async getMeta(filters: NetworkFilters = {}) {
    const ubigeoRows = await this.networkRepo
      .createQueryBuilder('n')
      .select('DISTINCT n.ubigeo_id', 'ubigeo_id')
      .where('n.ubigeo_id IS NOT NULL')
      .getRawMany<{ ubigeo_id: string }>();

    const ubigeoIds = ubigeoRows.map((r) => Number(r.ubigeo_id)).filter(Boolean);
    const locationUbigeos = ubigeoIds.length
      ? await this.ubigeoRepo
          .createQueryBuilder('u')
          .where('u.id IN (:...ids)', { ids: ubigeoIds })
          .orderBy('u.distrito', 'ASC')
          .getMany()
      : [];

    const ubigeos = await this.ubigeoRepo.find({ order: { ubigeo_reniec: 'ASC' } });
    const olts = await this.oltRepo.find({
      relations: ['spliters', 'spliters.boxnavs', 'spliters.boxnavs.portboxnavs'],
      order: { id: 'ASC' },
    });
    const antenas = await this.antenaRepo.find({ order: { id: 'ASC' } });
    const users = await this.userRepo
      .createQueryBuilder('u')
      .innerJoin('u.networks', 'n')
      .select(['u.id', 'u.name'])
      .groupBy('u.id')
      .orderBy('u.name', 'ASC')
      .getMany();

    const direcciones = await this.getFilteredDirecciones(filters);

    return {
      locations: locationUbigeos.map((u) => ({ id: u.id, distrito: u.distrito })),
      direcciones,
      ubigeos,
      olts,
      antenas,
      users,
    };
  }

  async create(body: any, authUserId: number) {
    const document = String(body.document).replace(/\D/g, '').trim();
    const name = String(body.name).trim();
    const codigoSlp = body.codigo_slp && String(body.codigo_slp).trim() !== '' ? String(body.codigo_slp).trim() : null;

    if (codigoSlp) {
      const slpExists = await this.networkRepo.findOne({ where: { codigo_slp: codigoSlp } });
      if (slpExists) throw new ValidationError({ codigo_slp: ['El código SLP ya está en uso.'] });
    }

    const activeNet = await this.networkRepo
      .createQueryBuilder('n')
      .innerJoin('n.client', 'c')
      .where('c.document = :doc', { doc: document })
      .andWhere('n.status = :status', { status: Network.ACTIVO })
      .getOne();

    if (activeNet) {
      throw new AppError('Cliente registrado y con servicio activo.', 400);
    }

    return AppDataSource.transaction(async (manager) => {
      const clientRepo = manager.getRepository(Client);
      const netRepo = manager.getRepository(Network);
      const eqRepo = manager.getRepository(Equipo);

      let client = await clientRepo.findOne({ where: { document } });
      if (!client) {
        client = await clientRepo.save(clientRepo.create({ document, name }));
      }

      let location = body.location;
      if (body.ubigeo_id) {
        const ubigeo = await manager.getRepository(Ubigeo).findOne({ where: { id: Number(body.ubigeo_id) } });
        if (ubigeo) location = ubigeo.distrito;
      }

      let networkableType: string;
      let networkableId: number;
      let portnumber = body.portnumber || null;

      if (validarFibra(body.type)) {
        const port = await manager.getRepository(Portboxnav).findOne({ where: { id: Number(body.portboxnav_id) } });
        if (!port) throw new AppError('Puerto NAP no encontrado.', 404);
        const occupied = await netRepo.findOne({
          where: { networkable_type: 'App\\Models\\Portboxnav', networkable_id: Number(port.id) },
        });
        if (occupied) {
          throw new AppError('El puerto de la caja NAV ya se encuentra ocupado.', 400);
        }
        portnumber = port.code;
        networkableType = 'App\\Models\\Portboxnav';
        networkableId = Number(port.id);
      } else {
        const antena = await manager.getRepository(Antena).findOne({ where: { id: Number(body.antena_id) } });
        if (!antena) throw new AppError('Antena no encontrada.', 404);
        networkableType = 'App\\Models\\Antena';
        networkableId = Number(antena.id);
      }

      const network = await netRepo.save(
        netRepo.create({
          date: new Date(body.date),
          portnumber,
          descripcion: body.descripcion || '',
          type: body.type,
          codigo_slp: codigoSlp,
          price: Number(body.price).toFixed(2),
          location,
          direccion: body.direccion,
          telefono: body.telefono ? String(body.telefono).trim() : null,
          latitude: String(body.latitude),
          longitude: String(body.longitude),
          zoom: body.zoom ? String(body.zoom) : '14',
          status: Network.ACTIVO,
          client_id: Number(client.id),
          ubigeo_id: Number(body.ubigeo_id),
          networkable_id: networkableId,
          networkable_type: networkableType,
          user_id: authUserId,
          pppoe_user: body.pppoe_user?.trim() || null,
          pppoe_password: body.pppoe_password?.trim() || null,
          pppoe_profile: body.pppoe_profile?.trim() || null,
          pppoe_service: body.pppoe_service?.trim() || 'pppoe',
          pppoe_remote_address: body.pppoe_remote_address?.trim() || null,
        })
      );

      network.code = `CI000${Number(network.id) + 1}`;
      await netRepo.save(network);
      network.client = client;

      if (body.addequipament && Array.isArray(body.equipos)) {
        for (const item of body.equipos) {
          await eqRepo.save(
            eqRepo.create({
              network_id: Number(network.id),
              descripcion: item.descripcionequipo,
              price: Number(item.priceequipo || 0).toFixed(2),
              mac: item.mac || null,
              type: item.tipoentrega,
            })
          );
        }
      }

      if (network.pppoe_user && network.pppoe_password) {
        await mikrotikService.provisionPppoe(network).catch((e) => {
          console.warn('[MikroTik] provisionPppoe skipped:', e.message);
        });
      }

      return network;
    });
  }

  async show(id: number, authUserId: number, isAdmin: boolean) {
    const network = await this.networkRepo.findOne({
      where: { id },
      relations: ['client', 'ubigeo', 'user', 'equipos'],
    });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    if (!isAdmin && network.user_id && Number(network.user_id) !== authUserId) {
      throw new AppError('No eres propietario del registro de cliente de internet.', 403);
    }
    await this.attachNetworkables([network]);
    return network;
  }

  async update(id: number, body: any, authUserId: number, isAdmin: boolean) {
    const network = await this.networkRepo.findOne({ where: { id }, relations: ['client'] });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    if (!isAdmin && network.user_id && Number(network.user_id) !== authUserId) {
      throw new AppError('No autorizado para acceder a este cliente de red.', 403);
    }

    const codigoSlp = body.codigo_slp && String(body.codigo_slp).trim() !== '' ? String(body.codigo_slp).trim() : null;
    if (codigoSlp) {
      const dup = await this.networkRepo.findOne({ where: { codigo_slp: codigoSlp, id: Not(id) } });
      if (dup) throw new ValidationError({ codigo_slp: ['El código SLP ya está en uso.'] });
    }

    return AppDataSource.transaction(async (manager) => {
      if (network.client_id && body.client_name) {
        const client = await manager.getRepository(Client).findOne({ where: { id: network.client_id } });
        if (client) {
          client.name = String(body.client_name).trim();
          await manager.getRepository(Client).save(client);
        }
      }

      let location = body.location;
      if (body.ubigeo_id) {
        const ubigeo = await manager.getRepository(Ubigeo).findOne({ where: { id: Number(body.ubigeo_id) } });
        if (ubigeo) location = ubigeo.distrito;
      }

      if (validarFibra(body.type)) {
        if (body.portboxnav_id && Number(body.portboxnav_id) !== Number(network.networkable_id)) {
          const port = await manager.getRepository(Portboxnav).findOne({ where: { id: Number(body.portboxnav_id) } });
          if (!port) throw new AppError('Puerto NAP no encontrado.', 404);
          const occupied = await manager.getRepository(Network).findOne({
            where: {
              networkable_type: 'App\\Models\\Portboxnav',
              networkable_id: Number(port.id),
              id: Not(id),
            },
          });
          if (occupied) throw new AppError('El puerto de la caja NAV ya se encuentra ocupado.', 400);
          network.portnumber = port.code;
          network.networkable_type = 'App\\Models\\Portboxnav';
          network.networkable_id = Number(port.id);
        }
      } else if (body.antena_id) {
        network.networkable_type = 'App\\Models\\Antena';
        network.networkable_id = Number(body.antena_id);
      }

      network.codigo_slp = codigoSlp;
      network.telefono = String(body.telefono).trim();
      network.location = location;
      network.type = body.type;
      network.price = Number(body.price).toFixed(2);
      network.direccion = body.direccion;
      network.latitude = String(body.latitude);
      network.longitude = String(body.longitude);
      network.zoom = body.zoom ? String(body.zoom) : network.zoom;
      network.ubigeo_id = body.ubigeo_id ? Number(body.ubigeo_id) : network.ubigeo_id;
      if (body.pppoe_user !== undefined) network.pppoe_user = body.pppoe_user?.trim() || null;
      if (body.pppoe_password !== undefined) network.pppoe_password = body.pppoe_password?.trim() || null;
      if (body.pppoe_profile !== undefined) network.pppoe_profile = body.pppoe_profile?.trim() || null;
      if (body.pppoe_service !== undefined) network.pppoe_service = body.pppoe_service?.trim() || 'pppoe';
      if (body.pppoe_remote_address !== undefined) network.pppoe_remote_address = body.pppoe_remote_address?.trim() || null;

      const saved = await manager.getRepository(Network).save(network);
      if (saved.pppoe_user && saved.pppoe_password) {
        await mikrotikService.provisionPppoe(saved).catch((e) => {
          console.warn('[MikroTik] provisionPppoe on update skipped:', e.message);
        });
      }
      return saved;
    });
  }

  async setStatus(id: number, status: string, authUserId: number, isAdmin: boolean) {
    const network = await this.networkRepo.findOne({ where: { id }, relations: ['client'] });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    if (!isAdmin && network.user_id && Number(network.user_id) !== authUserId) {
      throw new AppError('No autorizado.', 403);
    }
    network.status = status;
    const saved = await this.networkRepo.save(network);
    if (status === Network.SUSPENDIDO) {
      await mikrotikService.suspendPppoe(saved).catch((e) => {
        console.warn('[MikroTik] suspendPppoe skipped:', e.message);
      });
    } else if (status === Network.ACTIVO) {
      await mikrotikService.reconnectPppoe(saved).catch((e) => {
        console.warn('[MikroTik] reconnectPppoe skipped:', e.message);
      });
    }
    return saved;
  }

  async remove(id: number, authUserId: number, isAdmin: boolean) {
    const network = await this.networkRepo.findOne({ where: { id } });
    if (!network) throw new AppError('Servicio no encontrado.', 404);
    if (!isAdmin && network.user_id && Number(network.user_id) !== authUserId) {
      throw new AppError('No autorizado.', 403);
    }
    await mikrotikService.cutPppoe(network).catch((e) => {
      console.warn('[MikroTik] cutPppoe on delete skipped:', e.message);
    });
    await this.networkRepo.delete({ id });
  }

  async addEquipo(networkId: number, body: { descripcion: string; type: string; price: number; mac?: string | null }) {
    const net = await this.networkRepo.findOne({ where: { id: networkId } });
    if (!net) throw new AppError('Servicio no encontrado.', 404);
    return this.equipoRepo.save(
      this.equipoRepo.create({
        network_id: networkId,
        descripcion: body.descripcion,
        type: body.type,
        price: Number(body.price).toFixed(2),
        mac: body.mac || null,
      })
    );
  }

  async updateEquipo(equipoId: number, body: { descripcion: string; type: string; price: number; mac?: string | null }) {
    const eq = await this.equipoRepo.findOne({ where: { id: equipoId } });
    if (!eq) throw new AppError('Equipo no encontrado.', 404);
    eq.descripcion = body.descripcion;
    eq.type = body.type;
    eq.price = Number(body.price).toFixed(2);
    eq.mac = body.mac || null;
    return this.equipoRepo.save(eq);
  }

  async deleteEquipo(equipoId: number) {
    const eq = await this.equipoRepo.findOne({ where: { id: equipoId } });
    if (!eq) throw new AppError('Equipo no encontrado.', 404);
    await this.equipoRepo.delete({ id: equipoId });
  }

  async exportExcel(filters: NetworkFilters): Promise<Buffer> {
    const rows = await this.buildQuery(filters).getMany();
    await this.attachNetworkables(rows);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Clientes Internet');
    sheet.columns = [
      { header: 'CÓDIGO', key: 'code', width: 14 },
      { header: 'DOCUMENTO', key: 'document', width: 14 },
      { header: 'CLIENTE', key: 'client', width: 32 },
      { header: 'TELÉFONO', key: 'telefono', width: 14 },
      { header: 'SERVICIO', key: 'type', width: 28 },
      { header: 'PRECIO', key: 'price', width: 12 },
      { header: 'DISTRITO', key: 'location', width: 18 },
      { header: 'DIRECCIÓN', key: 'direccion', width: 32 },
      { header: 'ESTADO', key: 'status', width: 14 },
      { header: 'FECHA', key: 'date', width: 16 },
    ];

    for (const n of rows) {
      sheet.addRow({
        code: n.code || '',
        document: n.client?.document || '',
        client: n.client?.name || '',
        telefono: n.telefono || '',
        type: n.type,
        price: Number(n.price),
        location: n.ubigeo?.distrito || n.location || '',
        direccion: n.direccion,
        status: n.status === Network.ACTIVO ? 'ACTIVO' : 'SUSPENDIDO',
        date: formatDate(n.date, 'DD/MM/YYYY'),
      });
    }

    const buf = await workbook.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async exportPdf(filters: NetworkFilters): Promise<Buffer> {
    const rows = await this.buildQuery(filters).getMany();
    await this.attachNetworkables(rows);
    return renderNetworksExportPdf(rows);
  }
}
