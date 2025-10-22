import { Entity, Column, PrimaryColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('comment_nodes')
export class CommentNode {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id: string;

  @Column({ type: 'varchar', length: 50 })
  scenario_id: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  parent_id: string;

  @Column({ type: 'int' })
  depth: number;

  @Column({ type: 'int', default: 0 })
  order: number;

  @Column({ type: 'varchar', length: 50 })
  author_id: string;

  @Column({ type: 'text' })
  text: string;

  @Column({ type: 'text', nullable: true })
  disclosure_tag: string;

  @Column({ type: 'text', nullable: true })
  image_url: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp with time zone', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  modified_by: string;

  @UpdateDateColumn({ type: 'timestamp with time zone', default: () => 'CURRENT_TIMESTAMP' })
  modified_at: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  message_id: string;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: string;
}

