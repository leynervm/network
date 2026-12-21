import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Formapay } from './Formapay';
import { uppercaseTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'payments' })
@Index(['paymentable_type', 'paymentable_id'])
export class Payment {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Index()
  @Column({ type: 'timestamp' })
  date: Date;

  @Index()
  @Column({ type: 'char', length: 7 })
  month: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;

  @Column({ type: 'varchar', length: 255, nullable: true, transformer: uppercaseTransformer })
  codetransferencia: string | null;

  @Column({ type: 'text', nullable: true, transformer: uppercaseTransformer })
  detalle: string | null;

  @Column({ type: 'smallint' })
  formapay_id: number;

  @Column({ type: 'bigint' })
  paymentable_id: number;

  @Column({ type: 'varchar', length: 255 })
  paymentable_type: string;

  @ManyToOne(() => Formapay, (formapay) => formapay.payments)
  @JoinColumn({ name: 'formapay_id' })
  formapay: Formapay;
}
