import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { AppDataSource } from '../../config/data-source';
import { User } from '../entities/User';
import { Role } from '../entities/Role';
import { Permission } from '../entities/Permission';
import { Acceso } from '../entities/Acceso';
import { Olt } from '../entities/Olt';
import { Spliter } from '../entities/Spliter';
import { Boxnav } from '../entities/Boxnav';
import { Portboxnav } from '../entities/Portboxnav';
import { Seriepago } from '../entities/Seriepago';
import { Formapay } from '../entities/Formapay';
import { Ubigeo } from '../entities/Ubigeo';

const PERMISSIONS_BY_TABLE: Record<string, Array<{ name: string; description: string }>> = {
  Usuarios: [
    { name: 'admin.users.index', description: 'Listar y buscar usuarios' },
    { name: 'admin.users.create', description: 'Crear nuevos usuarios' },
    { name: 'admin.users.edit', description: 'Editar usuarios y cambiar contraseñas' },
    { name: 'admin.users.delete', description: 'Eliminar usuarios' },
  ],
  Roles: [
    { name: 'admin.roles.index', description: 'Listar roles y permisos del sistema' },
    { name: 'admin.roles.create', description: 'Crear nuevos roles' },
    { name: 'admin.roles.edit', description: 'Editar roles y asignar permisos' },
    { name: 'admin.roles.delete', description: 'Eliminar roles' },
  ],
  OLTs: [
    { name: 'admin.olts.index', description: 'Listar OLTs' },
    { name: 'admin.olts.create', description: 'Crear OLT' },
    { name: 'admin.olts.edit', description: 'Editar OLT' },
    { name: 'admin.olts.delete', description: 'Eliminar OLT' },
    { name: 'admin.olts.show', description: 'Ver detalle y puertos OLT' },
  ],
  Splitters: [
    { name: 'admin.spliters.index', description: 'Listar Splitters' },
    { name: 'admin.spliters.create', description: 'Crear Splitters' },
    { name: 'admin.spliters.edit', description: 'Editar Splitters' },
    { name: 'admin.spliters.delete', description: 'Eliminar Splitters' },
  ],
  'Cajas NAP': [
    { name: 'admin.boxnavs.index', description: 'Listar Cajas NAP' },
    { name: 'admin.boxnavs.create', description: 'Crear Cajas NAP' },
    { name: 'admin.boxnavs.edit', description: 'Editar Cajas NAP' },
    { name: 'admin.boxnavs.delete', description: 'Eliminar Cajas NAP' },
  ],
  'Puertos NAP': [
    { name: 'admin.portboxnavs.index', description: 'Ver puertos de Cajas NAP' },
    { name: 'admin.portboxnavs.edit', description: 'Modificar estado de puertos' },
  ],
  Antenas: [
    { name: 'admin.antenas.index', description: 'Listar Antenas' },
    { name: 'admin.antenas.create', description: 'Crear Antenas' },
    { name: 'admin.antenas.edit', description: 'Editar Antenas' },
    { name: 'admin.antenas.delete', description: 'Eliminar Antenas' },
  ],
  Clientes: [
    { name: 'admin.clients.index', description: 'Listar Clientes' },
    { name: 'admin.clients.create', description: 'Registrar Clientes' },
    { name: 'admin.clients.edit', description: 'Editar Clientes' },
    { name: 'admin.clients.delete', description: 'Eliminar Clientes' },
  ],
  Redes: [
    { name: 'admin.networks.index', description: 'Listar Conexiones de Red' },
    { name: 'admin.networks.create', description: 'Crear Conexiones de Red' },
    { name: 'admin.networks.edit', description: 'Editar Conexiones de Red' },
    { name: 'admin.networks.delete', description: 'Eliminar Conexiones de Red' },
    { name: 'admin.networks.show', description: 'Ver Detalle de Red / Recibos' },
  ],
  Recibos: [
    { name: 'admin.recibos.index', description: 'Listar Recibos' },
    { name: 'admin.recibos.create', description: 'Generar Recibos' },
    { name: 'admin.recibos.edit', description: 'Editar Recibos' },
    { name: 'admin.recibos.delete', description: 'Eliminar o anular Recibos' },
    { name: 'admin.recibos.print', description: 'Imprimir Recibo PDF' },
  ],
  Pagos: [
    { name: 'admin.payments.index', description: 'Listar Pagos' },
    { name: 'admin.payments.create', description: 'Registrar Pagos' },
    { name: 'admin.payments.edit', description: 'Editar Pagos' },
    { name: 'admin.payments.delete', description: 'Eliminar Pagos' },
  ],
  Productos: [
    { name: 'admin.products.index', description: 'Listar Productos' },
    { name: 'admin.products.create', description: 'Crear Productos' },
    { name: 'admin.products.edit', description: 'Editar Productos' },
    { name: 'admin.products.delete', description: 'Eliminar Productos' },
  ],
  Marcas: [
    { name: 'admin.marcas.index', description: 'Listar Marcas' },
    { name: 'admin.marcas.create', description: 'Crear Marcas' },
    { name: 'admin.marcas.edit', description: 'Editar Marcas' },
    { name: 'admin.marcas.delete', description: 'Eliminar Marcas' },
  ],
  Equipos: [
    { name: 'admin.equipos.index', description: 'Listar Equipos' },
    { name: 'admin.equipos.create', description: 'Crear Equipos' },
    { name: 'admin.equipos.edit', description: 'Editar Equipos' },
    { name: 'admin.equipos.delete', description: 'Eliminar Equipos' },
  ],
  'Series de Pago': [
    { name: 'admin.seriepagos.index', description: 'Listar Series de Pago' },
    { name: 'admin.seriepagos.create', description: 'Crear Series de Pago' },
    { name: 'admin.seriepagos.edit', description: 'Editar Series de Pago' },
    { name: 'admin.seriepagos.delete', description: 'Eliminar Series de Pago' },
  ],
  'Formas de Pago': [
    { name: 'admin.formapays.index', description: 'Listar Formas de Pago' },
    { name: 'admin.formapays.create', description: 'Crear Formas de Pago' },
    { name: 'admin.formapays.edit', description: 'Editar Formas de Pago' },
    { name: 'admin.formapays.delete', description: 'Eliminar Formas de Pago' },
  ],
  Reportes: [
    { name: 'admin.reports.index', description: 'Ver Reportes Generales del Sistema' },
  ],
  'Notificaciones Yape': [
    { name: 'admin.yape.notifications', description: 'Ver Webhook y Notificaciones Yape' },
    { name: 'admin.yape.delete', description: 'Eliminar Notificaciones Yape' },
  ],
};

async function seedUsers() {
  const userRepo = AppDataSource.getRepository(User);
  const passwordHash = await bcrypt.hash('12345678', 10);

  let admin = await userRepo.findOne({ where: { email: 'admin@gmail.com' } });
  if (!admin) {
    admin = userRepo.create({
      name: 'Administrador',
      email: 'admin@gmail.com',
      password: passwordHash,
      is_admin: User.IS_ADMIN,
    });
    await userRepo.save(admin);
  }

  let eliceo = await userRepo.findOne({ where: { email: 'eliceo@gmail.com' } });
  if (!eliceo) {
    eliceo = userRepo.create({
      name: 'Eliceo',
      email: 'eliceo@gmail.com',
      password: passwordHash,
      is_admin: User.NOT_ADMIN,
    });
    await userRepo.save(eliceo);
  }

  const accesoRepo = AppDataSource.getRepository(Acceso);
  const existingAcceso = await accesoRepo.count();
  if (existingAcceso === 0) {
    await accesoRepo.save(
      accesoRepo.create({
        date: new Date(),
        status: 1,
        description: 'Sistema activo',
        user_id: admin.id,
      })
    );
  }
  console.log('[Seed] Users & Acceso seeded.');
}

async function seedPermissionsAndRoles() {
  const permRepo = AppDataSource.getRepository(Permission);
  const roleRepo = AppDataSource.getRepository(Role);
  const userRepo = AppDataSource.getRepository(User);

  const allPerms: Permission[] = [];
  for (const [tableName, items] of Object.entries(PERMISSIONS_BY_TABLE)) {
    for (const item of items) {
      let perm = await permRepo.findOne({ where: { name: item.name, guard_name: 'web' } });
      if (!perm) {
        perm = permRepo.create({
          name: item.name,
          guard_name: 'web',
          table_name: tableName,
          description: item.description,
        });
      } else {
        perm.table_name = tableName;
        perm.description = item.description;
      }
      await permRepo.save(perm);
      allPerms.push(perm);
    }
  }

  let roleAdmin = await roleRepo.findOne({ where: { name: 'admin', guard_name: 'web' }, relations: ['permissions'] });
  if (!roleAdmin) {
    roleAdmin = roleRepo.create({ name: 'admin', guard_name: 'web' });
  }
  roleAdmin.permissions = allPerms;
  await roleRepo.save(roleAdmin);

  const tecnicoTables = ['OLTs', 'Splitters', 'Cajas NAP', 'Puertos NAP', 'Antenas', 'Clientes', 'Redes', 'Equipos', 'Marcas', 'Productos'];
  let roleTecnico = await roleRepo.findOne({ where: { name: 'tecnico', guard_name: 'web' }, relations: ['permissions'] });
  if (!roleTecnico) {
    roleTecnico = roleRepo.create({ name: 'tecnico', guard_name: 'web' });
  }
  roleTecnico.permissions = allPerms.filter((p) => p.table_name && tecnicoTables.includes(p.table_name));
  await roleRepo.save(roleTecnico);

  const asistenteTables = ['Clientes', 'Recibos', 'Pagos', 'Series de Pago', 'Formas de Pago', 'Reportes', 'Notificaciones Yape'];
  const asistenteExtras = ['admin.networks.index', 'admin.networks.show', 'admin.products.index'];
  let roleAsistente = await roleRepo.findOne({ where: { name: 'asistente', guard_name: 'web' }, relations: ['permissions'] });
  if (!roleAsistente) {
    roleAsistente = roleRepo.create({ name: 'asistente', guard_name: 'web' });
  }
  roleAsistente.permissions = allPerms.filter(
    (p) => (p.table_name && asistenteTables.includes(p.table_name)) || asistenteExtras.includes(p.name)
  );
  await roleRepo.save(roleAsistente);

  const adminUser = await userRepo.findOne({ where: { email: 'admin@gmail.com' }, relations: ['roles'] });
  if (adminUser) {
    adminUser.roles = [roleAdmin];
    await userRepo.save(adminUser);
  }

  const eliceoUser = await userRepo.findOne({ where: { email: 'eliceo@gmail.com' }, relations: ['roles'] });
  if (eliceoUser && !eliceoUser.roles?.some((r) => r.name === 'tecnico')) {
    eliceoUser.roles = [...(eliceoUser.roles || []), roleTecnico];
    await userRepo.save(eliceoUser);
  }

  console.log('[Seed] Permissions & Roles seeded.');
}

async function seedOlt() {
  const oltRepo = AppDataSource.getRepository(Olt);
  const existing = await oltRepo.count();
  if (existing > 0) return;

  const spliterRepo = AppDataSource.getRepository(Spliter);
  const boxnavRepo = AppDataSource.getRepository(Boxnav);
  const portRepo = AppDataSource.getRepository(Portboxnav);

  const outsOLT = 16;
  const olt = await oltRepo.save(oltRepo.create({ name: 'OLT PRINCIPAL', outs: outsOLT }));

  for (let i = 0; i < outsOLT; i++) {
    const spliter = await spliterRepo.save(
      spliterRepo.create({
        name: `SPLITER ${i + 1}`,
        code: String(i + 1),
        outs: 16,
        direccion: '',
        olt_id: olt.id,
      })
    );

    for (let j = 0; j < spliter.outs; j++) {
      const codeBoxnav = `${spliter.code.trim()}-${j + 1}`;
      const boxnav = await boxnavRepo.save(
        boxnavRepo.create({
          name: `CAJA NAP ${codeBoxnav}`,
          code: codeBoxnav,
          outs: 8,
          direccion: '',
          status: Boxnav.DISPONIBLE,
          spliter_id: spliter.id,
          splitter_port: j + 1,
        })
      );

      const ports: Portboxnav[] = [];
      for (let k = 0; k < boxnav.outs; k++) {
        ports.push(
          portRepo.create({
            code: `PORT-${k + 1}`,
            status: Portboxnav.DISPONIBLE,
            boxnav_id: boxnav.id,
          })
        );
      }
      await portRepo.save(ports);
    }
  }
  console.log('[Seed] OLT Principal, Splitters, Boxnavs & Ports seeded.');
}

async function seedSeriepagosAndFormapays() {
  const serieRepo = AppDataSource.getRepository(Seriepago);
  if ((await serieRepo.count()) === 0) {
    await serieRepo.save([
      serieRepo.create({ descripcion: 'BOLETA DE VENTA', serie: 'B001', contador: 0 }),
      serieRepo.create({ descripcion: 'FACTURA DE VENTA', serie: 'F001', contador: 0 }),
    ]);
  }

  const formapayRepo = AppDataSource.getRepository(Formapay);
  if ((await formapayRepo.count()) === 0) {
    await formapayRepo.save([
      formapayRepo.create({ name: 'EFECTIVO', type: Formapay.EFECTIVO }),
      formapayRepo.create({ name: 'TRANSFERENCIA', type: Formapay.TRANSFERENCIA }),
      formapayRepo.create({ name: 'YAPE', type: Formapay.TRANSFERENCIA }),
    ]);
  }
  console.log('[Seed] Seriepagos & Formapays seeded.');
}

async function seedUbigeos() {
  const ubigeoRepo = AppDataSource.getRepository(Ubigeo);
  if ((await ubigeoRepo.count()) > 0) return;

  const phpSeederPath = path.resolve(__dirname, '../../../../database/seeders/UbigeoSeeder.php');
  if (!fs.existsSync(phpSeederPath)) {
    console.log('[Seed] UbigeoSeeder.php not found, skipping ubigeos.');
    return;
  }

  const content = fs.readFileSync(phpSeederPath, 'utf-8');
  const blocks = content.split('Ubigeo::firstOrCreate([');
  const records: Partial<Ubigeo>[] = [];

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i].split(']);')[0];
    const extract = (key: string): string | null => {
      const m = block.match(new RegExp(`"${key}"\\s*=>\\s*"([^"]*)"`));
      return m ? m[1] : null;
    };
    const ubigeo_reniec = extract('ubigeo_reniec');
    const ubigeo_inei = extract('ubigeo_inei');
    const departamento = extract('departamento');
    const provincia = extract('provincia');
    const distrito = extract('distrito');
    if (ubigeo_reniec && ubigeo_inei && departamento && provincia && distrito) {
      records.push({
        ubigeo_reniec,
        ubigeo_inei,
        departamento_inei: extract('departamento_inei') || '',
        departamento,
        provincia_inei: extract('provincia_inei') || '',
        provincia,
        distrito,
        region: extract('region') || departamento,
        superficie: extract('superficie'),
        altitud: extract('altitud'),
        latitud: extract('latitud'),
        longitud: extract('longitud'),
      });
    }
  }

  const chunkSize = 200;
  for (let i = 0; i < records.length; i += chunkSize) {
    await ubigeoRepo.insert(records.slice(i, i + chunkSize));
  }
  console.log(`[Seed] ${records.length} Ubigeos seeded.`);
}

async function main() {
  await AppDataSource.initialize();
  await seedUsers();
  await seedPermissionsAndRoles();
  await seedOlt();
  await seedSeriepagosAndFormapays();
  await seedUbigeos();
  await AppDataSource.destroy();
  console.log('[Seed] All seeders completed successfully.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
