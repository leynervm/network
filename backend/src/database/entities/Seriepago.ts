import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Recibo } from './Recibo';
import { uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'seriepagos' })
export class Seriepago {
  @PrimaryGeneratedColumn({ type: 'smallint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  descripcion: string;

  @Column({ type: 'char', length: 4, unique: true, transformer: uppercaseRequiredTransformer })
  serie: string;

  @Column({ type: 'integer' })
  contador: number;

  @OneToMany(() => Recibo, (recibo) => recibo.seriepago)
  recibos: Recibo[];
}
