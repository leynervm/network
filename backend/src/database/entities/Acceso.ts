import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';

@Entity({ name: 'accesos' })
export class Acceso {
  static readonly SUSPENDIDO = 0;
  static readonly ACTIVO = 1;
  static readonly BAJA = 2;

  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'timestamp' })
  date: Date;

  @Column({ type: 'smallint' })
  status: number;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'bigint', nullable: true })
  user_id: number | null;

  @ManyToOne(() => User, (user) => user.accesos, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  isActive(): boolean {
    return Number(this.status) === Acceso.ACTIVO;
  }

  isSuspended(): boolean {
    return Number(this.status) !== Acceso.ACTIVO;
  }
}
