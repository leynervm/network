"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../config/data-source");
const Acceso_1 = require("./entities/Acceso");
async function main() {
    const rawAction = (process.argv[2] || '').trim().toLowerCase();
    const description = process.argv[3] ? process.argv[3].trim() : null;
    const userId = process.argv[4] ? Number(process.argv[4]) : null;
    const statusMap = {
        activar: { status: Acceso_1.Acceso.ACTIVO, label: 'ACTIVO' },
        activo: { status: Acceso_1.Acceso.ACTIVO, label: 'ACTIVO' },
        suspender: { status: Acceso_1.Acceso.SUSPENDIDO, label: 'SUSPENDIDO' },
        baja: { status: Acceso_1.Acceso.BAJA, label: 'DADO DE BAJA' },
    };
    if (!rawAction || !statusMap[rawAction]) {
        console.log('Uso: npm run system:access -- <activar|suspender|baja> [descripcion] [user_id]');
        process.exit(rawAction ? 1 : 0);
    }
    await data_source_1.AppDataSource.initialize();
    try {
        const repo = data_source_1.AppDataSource.getRepository(Acceso_1.Acceso);
        const selected = statusMap[rawAction];
        const record = await repo.save(repo.create({
            status: selected.status,
            description,
            date: new Date(),
            user_id: userId || null,
        }));
        console.log(`[Acceso] Estado actualizado a ${selected.label} (id=${record.id}).`);
    }
    finally {
        await data_source_1.AppDataSource.destroy();
    }
}
main().catch((err) => {
    console.error('[Acceso] Error:', err);
    process.exit(1);
});
