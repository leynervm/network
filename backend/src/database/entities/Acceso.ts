import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity({ name: 'accesos' })
export class Acceso {
  static readonly SUSPENDIDO = 0;
  static readonly ACTIVO = 1;
  static readonly BAJA = 2;
  static readonly LIMIT_SUCURSALS = 2;

  @PrimaryGeneratedColumn({ type: 'smallint', unsigned: true })
  id: number;

  @Column({ type: 'int', default: 0 })
  access: number;

  @Column({ type: 'smallint', unsigned: true, nullable: true, default: 2 })
  limitsucursals: number | null;

  @Column({ type: 'int', default: 0 })
  validatemail: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  dominio: string | null;

  @Column({ type: 'int', nullable: true })
  descripcion: number | null;

  isActive(): boolean {
    return Number(this.access) === Acceso.ACTIVO;
  }

  hasAccess(): boolean {
    return Number(this.access) === Acceso.ACTIVO;
  }

  isSuspended(): boolean {
    return Number(this.access) !== Acceso.ACTIVO;
  }

  verifyemail(): boolean {
    return Number(this.validatemail) === Acceso.ACTIVO;
  }

  unlimit(): boolean {
    return this.limitsucursals === null || this.limitsucursals === undefined;
  }
}
