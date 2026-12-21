import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Boxnav } from './Boxnav';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'portboxnavs' })
export class Portboxnav {
  static readonly DISPONIBLE = '0';
  static readonly OCUPADO = '1';

  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  code: string;

  @Column({ type: 'char', length: 1, default: '0' })
  status: string;

  @Column({ type: 'bigint' })
  boxnav_id: number;

  @Index()
  @Column({ type: 'varchar', length: 255, nullable: true, transformer: uppercaseTransformer })
  alias: string | null;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;

  @ManyToOne(() => Boxnav, (boxnav) => boxnav.portboxnavs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'boxnav_id' })
  boxnav: Boxnav;
}
