import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity({ name: 'sessions' })
export class Session {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id: string;

  @Index()
  @Column({ type: 'bigint', nullable: true })
  user_id: number | null;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address: string | null;

  @Column({ type: 'text', nullable: true })
  user_agent: string | null;

  @Column({ type: 'text', nullable: true })
  payload: string | null;

  @Index()
  @Column({ type: 'integer' })
  last_activity: number;
}
