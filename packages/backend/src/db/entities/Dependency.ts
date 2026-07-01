import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { Tile } from './Tile';

export type DependencyType = 'blocks' | 'blocked_by' | 'relates_to';

@Entity('dependencies')
@Unique('unique_dependency', ['sourceTileId', 'targetTileId'])
@Index('idx_dependencies_source', ['sourceTileId'])
@Index('idx_dependencies_target', ['targetTileId'])
export class Dependency {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'source_tile_id', type: 'uuid' })
  sourceTileId!: string;

  @Column({ name: 'target_tile_id', type: 'uuid' })
  targetTileId!: string;

  @Column({ type: 'varchar', length: 20 })
  type!: DependencyType;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => Tile, (tile) => tile.dependencies, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'source_tile_id' })
  sourceTile!: Tile;

  @ManyToOne(() => Tile, (tile) => tile.dependentTiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'target_tile_id' })
  targetTile!: Tile;
}
