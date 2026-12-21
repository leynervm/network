import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Ubigeo } from './Ubigeo';
import { Network } from './Network';
import { Recibo } from './Recibo';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'clients' })
export class Client {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Index()
  @Column({ type: 'char', length: 11 })
  document: string;

  @Index()
  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;

  @Column({ type: 'bigint', nullable: true })
  ubigeo_id: number | null;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;

  @ManyToOne(() => Ubigeo, (ubigeo) => ubigeo.clients, { nullable: true })
  @JoinColumn({ name: 'ubigeo_id' })
  ubigeo: Ubigeo | null;

  @OneToMany(() => Network, (network) => network.client)
  networks: Network[];

  @OneToMany(() => Recibo, (recibo) => recibo.client)
  recibos: Recibo[];
}
