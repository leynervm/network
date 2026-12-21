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
  const acceso = await repo.findOne({
    where: {},
    order: { id: 'ASC' },
  });

  if (!acceso) {
    return {
      hasAccess: false,
      status: Acceso.SUSPENDIDO,
      description: null,
      message: 'Acceso al sistema se encuentra restringido. Comunicarse con el administrador.',
    };
  }

  const descStr =
    acceso.descripcion !== null && acceso.descripcion !== undefined
      ? String(acceso.descripcion)
      : null;

  if (acceso.isSuspended()) {
    const prefix =
      Number(acceso.access) === Acceso.BAJA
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
