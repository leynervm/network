import { AppDataSource } from '../../config/data-source';
import { Acceso } from '../../database/entities/Acceso';

export interface SystemAccessState {
  hasAccess: boolean;
  status: number;
  description: string | null;
  message: string;
}

export async function getSystemAccessState(): Promise<SystemAccessState> {
  const repo = AppDataSource.getRepository(Acceso);
  const ultimoAcceso = await repo.findOne({
    where: {},
    order: { id: 'DESC' },
  });

  if (!ultimoAcceso) {
    return {
      hasAccess: false,
      status: Acceso.SUSPENDIDO,
      description: null,
      message: 'Acceso al sistema se encuentra restringido. Comunicarse con el administrador.',
    };
  }

  if (ultimoAcceso.isSuspended()) {
    const prefix =
      Number(ultimoAcceso.status) === Acceso.BAJA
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
