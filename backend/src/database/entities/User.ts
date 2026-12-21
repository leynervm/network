import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Acceso } from './Acceso';
import { Network } from './Network';
import { Role } from './Role';
import { Permission } from './Permission';

@Entity({ name: 'users' })
export class User {
  static readonly IS_ADMIN = '1';
  static readonly NOT_ADMIN = '0';

  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'timestamp', nullable: true })
  email_verified_at: Date | null;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'char', length: 1, default: '0' })
  is_admin: string;

  @Column({ type: 'text', nullable: true })
  two_factor_secret: string | null;

  @Column({ type: 'text', nullable: true })
  two_factor_recovery_codes: string | null;

  @Column({ type: 'timestamp', nullable: true })
  two_factor_confirmed_at: Date | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  remember_token: string | null;

  @Column({ type: 'bigint', nullable: true })
  current_team_id: number | null;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  profile_photo_path: string | null;

  @CreateDateColumn({ type: 'timestamp', nullable: true })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp', nullable: true })
  updated_at: Date;

  @OneToMany(() => Acceso, (acceso) => acceso.user)
  accesos: Acceso[];

  @OneToMany(() => Network, (network) => network.user)
  networks: Network[];

  @ManyToMany(() => Role, (role) => role.users)
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles: Role[];

  @ManyToMany(() => Permission)
  @JoinTable({
    name: 'user_permissions',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions: Permission[];
}
