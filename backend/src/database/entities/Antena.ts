import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'antenas' })
export class Antena {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  direccion: string | null;
}
