import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Team } from './Team';
import { Tile } from './Tile';
import { TileGroup } from './TileGroup';
import { Integration } from './Integration';
import { ActivityLog } from './ActivityLog';

export interface BoardConfig {
  gridSize: number;
  snapToGrid: boolean;
  showDependencies: boolean;
  defaultTileWidth: number;
  defaultTileHeight: number;
  backgroundColor: string;
}

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'team_id', type: 'uuid' })
  teamId!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'jsonb', name: 'board_config', default: {
    gridSize: 20,
    snapToGrid: true,
    showDependencies: true,
    defaultTileWidth: 200,
    defaultTileHeight: 150,
    backgroundColor: '#1a1a2e',
  } })
  boardConfig!: BoardConfig;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Team, (team) => team.projects, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'team_id' })
  team!: Team;

  @OneToMany(() => Tile, (tile) => tile.project)
  tiles!: Tile[];

  @OneToMany(() => TileGroup, (group) => group.project)
  tileGroups!: TileGroup[];

  @OneToMany(() => Integration, (integration) => integration.project)
  integrations!: Integration[];

  @OneToMany(() => ActivityLog, (log) => log.project)
  activityLogs!: ActivityLog[];
}
