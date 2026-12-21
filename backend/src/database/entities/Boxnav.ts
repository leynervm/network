import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Spliter } from './Spliter';
import { Portboxnav } from './Portboxnav';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'boxnavs' })
export class Boxnav {
  static readonly DISPONIBLE = '0';
  static readonly OCUPADO = '1';

  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'varchar', length: 12, transformer: uppercaseRequiredTransformer })
  code: string;

  @Column({ type: 'smallint' })
  outs: number;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;

  @Column({ type: 'char', length: 1, default: '0' })
  status: string;

  @Column({ type: 'bigint' })
  spliter_id: number;

  @Column({ type: 'integer', nullable: true })
  splitter_port: number | null;

  @ManyToOne(() => Spliter, (spliter) => spliter.boxnavs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'spliter_id' })
  spliter: Spliter;

  @OneToMany(() => Portboxnav, (port) => port.boxnav)
  portboxnavs: Portboxnav[];
}
