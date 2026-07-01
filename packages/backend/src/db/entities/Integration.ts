import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Project } from './Project';

export type IntegrationService = 'github' | 'slack' | 'jira';

export interface IntegrationConfig {
  accessToken?: string;
  refreshToken?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  repoOwner?: string;
  repoName?: string;
  channelId?: string;
  channelName?: string;
  jiraHost?: string;
  jiraProjectKey?: string;
}

@Entity('integrations')
export class Integration {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId!: string;

  @Column({ type: 'varchar', length: 50 })
  service!: IntegrationService;

  @Column({ type: 'jsonb' })
  config!: IntegrationConfig;

  @Column({ type: 'boolean', default: true })
  enabled!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Project, (project) => project.integrations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project!: Project;
}
