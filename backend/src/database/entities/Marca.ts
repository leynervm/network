import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Product } from './Product';
import { uppercaseRequiredTransformer } from '../transformers/uppercase.transformer';

@Entity({ name: 'marcas' })
export class Marca {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, transformer: uppercaseRequiredTransformer })
  name: string;

  @OneToMany(() => Product, (product) => product.marca)
  products: Product[];
}
