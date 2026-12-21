import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { Spliter } from './Spliter';
import { uppercaseTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'spliter_ports' })
@Unique(['spliter_id', 'port_number'])
export class SpliterPort {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Index()
  @Column({ type: 'bigint' })
  spliter_id: number;

  @Column({ type: 'integer' })
  port_number: number;

  @Column({ type: 'varchar', length: 255, nullable: true, transformer: uppercaseTransformer })
  alias: string | null;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;

  @ManyToOne(() => Spliter, (spliter) => spliter.ports, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'spliter_id' })
  spliter: Spliter;
}
