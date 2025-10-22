import { Entity, Column, PrimaryColumn, CreateDateColumn } from 'typeorm';

@Entity('members')
export class Member {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  handle: string;

  @Column({ type: 'text', nullable: true })
  avatar_url: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  role: string;

  @Column({ type: 'text', nullable: true })
  scapper_url: string;

  @CreateDateColumn({ type: 'timestamp with time zone', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;
}


