"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSystemAccessState = getSystemAccessState;
const data_source_1 = require("../../config/data-source");
const Acceso_1 = require("../../database/entities/Acceso");
async function getSystemAccessState() {
    const repo = data_source_1.AppDataSource.getRepository(Acceso_1.Acceso);
    const ultimoAcceso = await repo.findOne({
        where: {},
        order: { id: 'DESC' },
    });
    if (!ultimoAcceso) {
        return {
            hasAccess: false,
            status: Acceso_1.Acceso.SUSPENDIDO,
            description: null,
            message: 'Acceso al sistema se encuentra restringido. Comunicarse con el administrador.',
        };
    }
    if (ultimoAcceso.isSuspended()) {
        const prefix = Number(ultimoAcceso.status) === Acceso_1.Acceso.BAJA
            ? 'El sistema ha sido dado de baja. '
            : 'El sistema se encuentra suspendido. ';
        const desc = ultimoAcceso.description || 'No puedes iniciar sesión en este momento.';
        return {
            hasAccess: false,
            status: Number(ultimoAcceso.status),
            description: ultimoAcceso.description,
            message: `${prefix}${desc}`,
        };
    }
    return {
        hasAccess: true,
        status: Number(ultimoAcceso.status),
        description: ultimoAcceso.description,
        message: 'Acceso al sistema activo.',
    };
}
