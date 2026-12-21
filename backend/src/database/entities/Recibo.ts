import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Seriepago } from './Seriepago';
import { Client } from './Client';
import { Network } from './Network';

@Entity({ name: 'recibos' })
export class Recibo {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Index()
  @Column({ type: 'timestamp' })
  date: Date;

  @Column({ type: 'date' })
  vencimiento: string;

  @Column({ type: 'varchar', length: 13, unique: true })
  seriecompleta: string;

  @Index()
  @Column({ type: 'char', length: 7 })
  month: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  descuento: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total: string;

  @Column({ type: 'char', length: 1, default: '0' })
  status: string;

  @Index()
  @Column({ type: 'smallint' })
  seriepago_id: number;

  @Index()
  @Column({ type: 'bigint' })
  client_id: number;

  @Index()
  @Column({ type: 'bigint', nullable: true })
  network_id: number | null;

  @ManyToOne(() => Seriepago, (seriepago) => seriepago.recibos)
  @JoinColumn({ name: 'seriepago_id' })
  seriepago: Seriepago;

  @ManyToOne(() => Client, (client) => client.recibos)
  @JoinColumn({ name: 'client_id' })
  client: Client;

  @ManyToOne(() => Network, (network) => network.recibos, {
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'network_id' })
  network: Network | null;
}
