import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { Olt } from './Olt';
import { uppercaseTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'olt_ports' })
@Unique(['olt_id', 'port_number'])
export class OltPort {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Index()
  @Column({ type: 'bigint' })
  olt_id: number;

  @Column({ type: 'integer' })
  port_number: number;

  @Column({ type: 'varchar', length: 255, nullable: true, transformer: uppercaseTransformer })
  alias: string | null;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;

  @ManyToOne(() => Olt, (olt) => olt.ports, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'olt_id' })
  olt: Olt;
}
