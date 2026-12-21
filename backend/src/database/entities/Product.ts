import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Marca } from './Marca';
import { uppercaseTransformer, uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'products' })
export class Product {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'text', transformer: uppercaseRequiredTransformer })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true, transformer: uppercaseTransformer })
  modelo: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  mac: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ip: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  pricebuy: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  pricesale: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  unit: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2 })
  stock: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  image: string | null;

  @Column({ type: 'bigint', nullable: true })
  marca_id: number | null;

  @ManyToOne(() => Marca, (marca) => marca.products, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'marca_id' })
  marca: Marca | null;
}
