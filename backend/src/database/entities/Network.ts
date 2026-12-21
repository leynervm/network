import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Client } from './Client';
import { Ubigeo } from './Ubigeo';
import { User } from './User';
import { Recibo } from './Recibo';
import { Equipo } from './Equipo';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'networks' })
export class Network {
  static readonly ALQUILADO = 'ALQUILADO';
  static readonly PROPIO = 'PROPIO';

  static readonly TV = 'CABLE TELEVISIÓN';
  static readonly FIBRA = 'FIBRA OPTICA';
  static readonly FIBRA_TV = 'FIBRA OPTICA + CABLE TELEVISIÓN';
  static readonly SATELITAL = 'INTERNET SATELITAL';

  static readonly ACTIVO = '0';
  static readonly SUSPENDIDO = '2';

  static readonly EQUIPO_ALQUILADO = 'ALQUILADO';
  static readonly EQUIPO_VENDIDO = 'VENDIDO';

  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Index()
  @Column({ type: 'timestamp' })
  date: Date;

  @Column({ type: 'varchar', length: 12, unique: true, nullable: true, transformer: uppercaseTransformer })
  code: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  portnumber: string | null;

  @Column({ type: 'text', transformer: uppercaseRequiredTransformer })
  descripcion: string;

  @Index()
  @Column({ type: 'varchar', length: 255 })
  type: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  codigo_slp: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price: string;

  @Column({ type: 'varchar', length: 255, nullable: true, transformer: uppercaseTransformer })
  location: string | null;

  @Column({ type: 'text', transformer: uppercaseRequiredTransformer })
  direccion: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  latitude: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  longitude: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  zoom: string | null;

  @Index()
  @Column({ type: 'char', length: 1, default: '0' })
  status: string;

  @Index()
  @Column({ type: 'bigint' })
  client_id: number;

  @Index()
  @Column({ type: 'bigint', nullable: true })
  ubigeo_id: number | null;

  @Column({ type: 'bigint', nullable: true })
  networkable_id: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  networkable_type: string | null;

  @Column({ type: 'bigint', nullable: true })
  user_id: number | null;

  @Index()
  @Column({ type: 'varchar', length: 100, nullable: true })
  pppoe_user: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  pppoe_password: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  pppoe_profile: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true, default: 'pppoe' })
  pppoe_service: string | null;

  @Column({ type: 'varchar', length: 45, nullable: true })
  pppoe_remote_address: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  mikrotik_secret_id: string | null;

  @ManyToOne(() => Client, (client) => client.networks)
  @JoinColumn({ name: 'client_id' })
  client: Client;

  @ManyToOne(() => Ubigeo, (ubigeo) => ubigeo.networks, { nullable: true })
  @JoinColumn({ name: 'ubigeo_id' })
  ubigeo: Ubigeo | null;

  @ManyToOne(() => User, (user) => user.networks, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @OneToMany(() => Recibo, (recibo) => recibo.network)
  recibos: Recibo[];

  @OneToMany(() => Equipo, (equipo) => equipo.network)
  equipos: Equipo[];
}
