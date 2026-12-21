import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Olt } from './Olt';
import { Boxnav } from './Boxnav';
import { SpliterPort } from './SpliterPort';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'spliters' })
export class Spliter {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'varchar', length: 4, transformer: uppercaseRequiredTransformer })
  code: string;

  @Column({ type: 'integer' })
  outs: number;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;

  @Column({ type: 'bigint' })
  olt_id: number;

  @ManyToOne(() => Olt, (olt) => olt.spliters, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'olt_id' })
  olt: Olt;

  @OneToMany(() => Boxnav, (boxnav) => boxnav.spliter)
  boxnavs: Boxnav[];

  @OneToMany(() => SpliterPort, (port) => port.spliter)
  ports: SpliterPort[];
}
