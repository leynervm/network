"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSystemAccessState = getSystemAccessState;
const data_source_1 = require("../../config/data-source");
const Acceso_1 = require("../../database/entities/Acceso");
async function getSystemAccessState() {
    const repo = data_source_1.AppDataSource.getRepository(Acceso_1.Acceso);
    const acceso = await repo.findOne({
        where: {},
        order: { id: 'ASC' },
    });
    if (!acceso) {
        return {
            hasAccess: false,
            status: Acceso_1.Acceso.SUSPENDIDO,
            description: null,
            message: 'Acceso al sistema se encuentra restringido. Comunicarse con el administrador.',
        };
    }
    const descStr = acceso.descripcion !== null && acceso.descripcion !== undefined
        ? String(acceso.descripcion)
        : null;
    if (acceso.isSuspended()) {
        const prefix = Number(acceso.access) === Acceso_1.Acceso.BAJA
            ? 'El sistema ha sido dado de baja. '
            : 'El sistema se encuentra suspendido. ';
        const desc = descStr || 'No puedes iniciar sesión en este momento.';
        return {
            hasAccess: false,
            status: Number(acceso.access),
            description: descStr,
            message: `${prefix}${desc}`,
        };
    }
    return {
        hasAccess: true,
        status: Number(acceso.access),
        description: descStr,
        message: 'Acceso al sistema activo.',
    };
}
