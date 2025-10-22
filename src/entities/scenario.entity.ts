import { Entity, Column, PrimaryColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('scenarios')
export class Scenario {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id: string;

  @Column({ type: 'varchar', length: 500 })
  title: string;

  @Column({ type: 'varchar', length: 255 })
  target_telegram_id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  target_topic_id: string;

  @Column({ type: 'text', array: true, nullable: true })
  member_ids: string[];

  @CreateDateColumn({ type: 'timestamp with time zone', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', default: () => 'CURRENT_TIMESTAMP' })
  updated_at: Date;

  @Column({ type: 'jsonb', nullable: true, default: '[]' })
  audit: any;
}

