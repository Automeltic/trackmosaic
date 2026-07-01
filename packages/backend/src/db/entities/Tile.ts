import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinColumn,
  JoinTable,
  Index,
} from 'typeorm';
import { Project } from './Project';
import { User } from './User';
import { TileGroup } from './TileGroup';
import { Dependency } from './Dependency';

export type TileStatus = 'todo' | 'in_progress' | 'done';

@Entity('tiles')
@Index('idx_tiles_project', ['projectId'])
@Index('idx_tiles_position', ['projectId', 'positionX', 'positionY'])
export class Tile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId!: string;

  @Column({ name: 'parent_tile_id', type: 'uuid', nullable: true })
  parentTileId?: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'varchar', length: 50, default: 'todo' })
  status!: TileStatus;

  @Column({ type: 'int', default: 0 })
  priority!: number;

  @Column({ type: 'varchar', length: 7, default: '#3b82f6' })
  color!: string;

  @Column({ name: 'assignee_id', type: 'uuid', nullable: true })
  assigneeId?: string;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate?: Date;

  @Column({ name: 'position_x', type: 'float', default: 0 })
  positionX!: number;

  @Column({ name: 'position_y', type: 'float', default: 0 })
  positionY!: number;

  @Column({ type: 'float', default: 200 })
  width!: number;

  @Column({ type: 'float', default: 150 })
  height!: number;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Project, (project) => project.tiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @ManyToOne(() => User, (user) => user.assignedTiles, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assignee_id' })
  assignee?: User;

  @ManyToOne(() => Tile, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'parent_tile_id' })
  parentTile?: Tile;

  @OneToMany(() => Tile, (tile) => tile.parentTile)
  subTiles!: Tile[];

  @ManyToMany(() => TileGroup, (group) => group.tiles)
  @JoinTable({
    name: 'tile_group_members',
    joinColumn: { name: 'tile_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'group_id', referencedColumnName: 'id' },
  })
  groups!: TileGroup[];

  @OneToMany(() => Dependency, (dep) => dep.sourceTile)
  dependencies!: Dependency[];

  @OneToMany(() => Dependency, (dep) => dep.targetTile)
  dependentTiles!: Dependency[];
}
