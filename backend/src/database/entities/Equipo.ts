import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Network } from './Network';
import { uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'equipos' })
export class Equipo {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'text', transformer: uppercaseRequiredTransformer })
  descripcion: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  price: string;

  @Column({ type: 'varchar', length: 255 })
  type: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  mac: string | null;

  @Column({ type: 'bigint' })
  network_id: number;

  @ManyToOne(() => Network, (network) => network.equipos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'network_id' })
  network: Network;
}
