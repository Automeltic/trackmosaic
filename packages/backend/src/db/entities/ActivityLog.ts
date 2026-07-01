import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Project } from './Project';
import { User } from './User';

export type ActivityEntityType = 'tile' | 'project' | 'group' | 'dependency';
export type ActivityAction = 'created' | 'updated' | 'deleted' | 'moved' | 'resized';

export interface ActivityChanges {
  old?: Record<string, unknown>;
  new?: Record<string, unknown>;
}

@Entity('activity_logs')
@Index('idx_activity_project_created', ['projectId', 'createdAt'])
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId!: string;

  @Column({ name: 'actor_id', type: 'uuid', nullable: true })
  actorId?: string;

  @Column({ type: 'varchar', length: 50, name: 'entity_type' })
  entityType!: ActivityEntityType;

  @Column({ type: 'uuid', name: 'entity_id' })
  entityId!: string;

  @Column({ type: 'varchar', length: 50 })
  action!: ActivityAction;

  @Column({ type: 'jsonb', nullable: true })
  changes?: ActivityChanges;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => Project, (project) => project.activityLogs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'actor_id' })
  actor?: User;
}
