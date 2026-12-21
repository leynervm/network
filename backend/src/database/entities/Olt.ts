import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Spliter } from './Spliter';
import { OltPort } from './OltPort';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'olts' })
export class Olt {
  static readonly ABCDARIO = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
    'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  ];

  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'char', length: 4, unique: true, nullable: true, transformer: uppercaseTransformer })
  code: string | null;

  @Column({ type: 'integer' })
  outs: number;

  @OneToMany(() => Spliter, (spliter) => spliter.olt)
  spliters: Spliter[];

  @OneToMany(() => OltPort, (port) => port.olt)
  ports: OltPort[];
}
