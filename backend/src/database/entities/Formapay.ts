import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
  OneToMany,
} from 'typeorm';
import { Payment } from './Payment';
import { uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'formapays' })
export class Formapay {
  static readonly EFECTIVO = '0';
  static readonly TRANSFERENCIA = '1';

  @PrimaryGeneratedColumn({ type: 'smallint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'char', length: 1, default: '0' })
  type: string;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;

  @OneToMany(() => Payment, (payment) => payment.formapay)
  payments: Payment[];
}
