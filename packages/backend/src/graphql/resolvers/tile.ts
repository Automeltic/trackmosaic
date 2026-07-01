import { dataSource } from '../../db/data-source';
import { Tile } from '../../db/entities/Tile';
import { TileGroup } from '../../db/entities/TileGroup';
import { Dependency } from '../../db/entities/Dependency';
import { Project } from '../../db/entities/Project';
import { TeamMember } from '../../db/entities/TeamMember';
import { ActivityLog } from '../../db/entities/ActivityLog';
import { User } from '../../db/entities/User';
import { GraphQLError } from 'graphql';

interface CreateTileInput {
  projectId: string;
  parentTileId?: string;
  title: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'done';
  priority?: number;
  color?: string;
  assigneeId?: string;
  dueDate?: string;
  positionX: number;
  positionY: number;
  width?: number;
  height?: number;
  metadata?: Record<string, unknown>;
}

interface UpdateTileInput {
  title?: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'done';
  priority?: number;
  color?: string;
  assigneeId?: string;
  dueDate?: string;
  parentTileId?: string;
  metadata?: Record<string, unknown>;
}

interface MoveTileInput {
  positionX: number;
  positionY: number;
}

interface ResizeTileInput {
  width: number;
  height: number;
}

interface TileFilterInput {
  status?: 'todo' | 'in_progress' | 'done';
  priority?: number;
  assigneeId?: string;
  color?: string;
  search?: string;
}

async function checkProjectAccess(projectId: string, userId: string, requireRole?: 'owner' | 'admin' | 'member'): Promise<boolean> {
  const project = await dataSource.getRepository(Project).findOne({ where: { id: projectId } });
  if (!project) {
    throw new GraphQLError('Project not found', {
      extensions: { code: 'NOT_FOUND' },
    });
  }

  const membership = await dataSource.getRepository(TeamMember).findOne({
    where: { teamId: project.teamId, userId },
  });

  if (!membership) {
    throw new GraphQLError('Not authorized to access this project', {
      extensions: { code: 'FORBIDDEN' },
    });
  }

  if (requireRole) {
    const roleHierarchy = ['member', 'admin', 'owner'];
    const userRoleIndex = roleHierarchy.indexOf(membership.role);
    const requiredRoleIndex = roleHierarchy.indexOf(requireRole);

    if (userRoleIndex < requiredRoleIndex) {
      throw new GraphQLError('Not authorized to perform this action', {
        extensions: { code: 'FORBIDDEN' },
      });
    }
  }

  return true;
}

export const tileResolvers = {
  Query: {
    tile: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(Tile).findOne({
        where: { id },
        relations: ['assignee', 'groups', 'dependencies', 'dependentTiles'],
      });
    },

    tiles: async (_: unknown, { projectId, filter }: { projectId: string; filter?: TileFilterInput }) => {
      const queryBuilder = dataSource.getRepository(Tile).createQueryBuilder('tile')
        .leftJoinAndSelect('tile.assignee', 'assignee')
        .leftJoinAndSelect('tile.groups', 'groups')
        .where('tile.project_id = :projectId', { projectId });

      if (filter) {
        if (filter.status) {
          queryBuilder.andWhere('tile.status = :status', { status: filter.status });
        }
        if (filter.priority !== undefined) {
          queryBuilder.andWhere('tile.priority = :priority', { priority: filter.priority });
        }
        if (filter.assigneeId) {
          queryBuilder.andWhere('tile.assignee_id = :assigneeId', { assigneeId: filter.assigneeId });
        }
        if (filter.color) {
          queryBuilder.andWhere('tile.color = :color', { color: filter.color });
        }
        if (filter.search) {
          queryBuilder.andWhere('(tile.title ILIKE :search OR tile.description ILIKE :search)', {
            search: `%${filter.search}%`,
          });
        }
      }

      return queryBuilder.orderBy('tile.position_y', 'ASC').addOrderBy('tile.position_x', 'ASC').getMany();
    },

    searchTiles: async (_: unknown, { projectId, query }: { projectId: string; query: string }) => {
      return dataSource.getRepository(Tile)
        .createQueryBuilder('tile')
        .where('tile.project_id = :projectId', { projectId })
        .andWhere('(tile.title ILIKE :query OR tile.description ILIKE :query)', {
          query: `%${query}%`,
        })
        .getMany();
    },
  },

  Mutation: {
    createTile: async (_: unknown, { input }: { input: CreateTileInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      await checkProjectAccess(input.projectId, context.userId);

      const tile = dataSource.getRepository(Tile).create({
        projectId: input.projectId,
        parentTileId: input.parentTileId,
        title: input.title,
        description: input.description,
        status: input.status || 'todo',
        priority: input.priority || 0,
        color: input.color || '#3b82f6',
        assigneeId: input.assigneeId,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
        positionX: input.positionX,
        positionY: input.positionY,
        width: input.width || 200,
        height: input.height || 150,
        metadata: input.metadata || {},
      });

      const savedTile = await dataSource.getRepository(Tile).save(tile);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: input.projectId,
        actorId: context.userId,
        entityType: 'tile',
        entityId: savedTile.id,
        action: 'created',
        changes: { new: { title: savedTile.title, status: savedTile.status } },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      return dataSource.getRepository(Tile).findOne({
        where: { id: savedTile.id },
        relations: ['assignee', 'groups'],
      });
    },

    updateTile: async (_: unknown, { id, input }: { id: string; input: UpdateTileInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const tile = await dataSource.getRepository(Tile).findOne({ where: { id } });
      if (!tile) {
        throw new GraphQLError('Tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(tile.projectId, context.userId);

      const oldValues: Record<string, unknown> = {};
      const newValues: Record<string, unknown> = {};

      if (input.title !== undefined) {
        oldValues.title = tile.title;
        newValues.title = input.title;
        tile.title = input.title;
      }
      if (input.description !== undefined) {
        oldValues.description = tile.description;
        newValues.description = input.description;
        tile.description = input.description;
      }
      if (input.status !== undefined) {
        oldValues.status = tile.status;
        newValues.status = input.status;
        tile.status = input.status;
      }
      if (input.priority !== undefined) {
        oldValues.priority = tile.priority;
        newValues.priority = input.priority;
        tile.priority = input.priority;
      }
      if (input.color !== undefined) {
        oldValues.color = tile.color;
        newValues.color = input.color;
        tile.color = input.color;
      }
      if (input.assigneeId !== undefined) {
        oldValues.assigneeId = tile.assigneeId;
        newValues.assigneeId = input.assigneeId;
        tile.assigneeId = input.assigneeId;
      }
      if (input.parentTileId !== undefined) {
        oldValues.parentTileId = tile.parentTileId;
        newValues.parentTileId = input.parentTileId;
        tile.parentTileId = input.parentTileId;
      }

      if (input.metadata !== undefined) {
        oldValues.metadata = tile.metadata;
        newValues.metadata = input.metadata;
        tile.metadata = input.metadata;
      }

      if (input.dueDate !== undefined) {
        oldValues.dueDate = tile.dueDate;
        newValues.dueDate = input.dueDate;
        tile.dueDate = input.dueDate ? new Date(input.dueDate) : undefined;
      }

      const savedTile = await dataSource.getRepository(Tile).save(tile);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: tile.projectId,
        actorId: context.userId,
        entityType: 'tile',
        entityId: tile.id,
        action: 'updated',
        changes: { old: oldValues, new: newValues },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      return dataSource.getRepository(Tile).findOne({
        where: { id: savedTile.id },
        relations: ['assignee', 'groups'],
      });
    },

    deleteTile: async (_: unknown, { id }: { id: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const tile = await dataSource.getRepository(Tile).findOne({ where: { id } });
      if (!tile) {
        throw new GraphQLError('Tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(tile.projectId, context.userId);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: tile.projectId,
        actorId: context.userId,
        entityType: 'tile',
        entityId: tile.id,
        action: 'deleted',
        changes: { old: { title: tile.title } },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      await dataSource.getRepository(Tile).delete(id);
      return true;
    },

    moveTile: async (_: unknown, { id, input }: { id: string; input: MoveTileInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const tile = await dataSource.getRepository(Tile).findOne({ where: { id } });
      if (!tile) {
        throw new GraphQLError('Tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(tile.projectId, context.userId);

      const oldPosition = { x: tile.positionX, y: tile.positionY };

      tile.positionX = input.positionX;
      tile.positionY = input.positionY;

      const savedTile = await dataSource.getRepository(Tile).save(tile);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: tile.projectId,
        actorId: context.userId,
        entityType: 'tile',
        entityId: tile.id,
        action: 'moved',
        changes: { old: oldPosition, new: { x: input.positionX, y: input.positionY } },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      return savedTile;
    },

    resizeTile: async (_: unknown, { id, input }: { id: string; input: ResizeTileInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const tile = await dataSource.getRepository(Tile).findOne({ where: { id } });
      if (!tile) {
        throw new GraphQLError('Tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(tile.projectId, context.userId);

      const oldSize = { width: tile.width, height: tile.height };

      tile.width = input.width;
      tile.height = input.height;

      const savedTile = await dataSource.getRepository(Tile).save(tile);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: tile.projectId,
        actorId: context.userId,
        entityType: 'tile',
        entityId: tile.id,
        action: 'resized',
        changes: { old: oldSize, new: { width: input.width, height: input.height } },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      return savedTile;
    },
  },

  Tile: {
    assignee: async (parent: Tile) => {
      if (!parent.assigneeId) return null;
      return dataSource.getRepository(User).findOne({ where: { id: parent.assigneeId } });
    },

    project: async (parent: Tile) => {
      return dataSource.getRepository(Project).findOne({ where: { id: parent.projectId } });
    },

    parentTile: async (parent: Tile) => {
      if (!parent.parentTileId) return null;
      return dataSource.getRepository(Tile).findOne({ where: { id: parent.parentTileId } });
    },

    subTiles: async (parent: Tile) => {
      return dataSource.getRepository(Tile).find({ where: { parentTileId: parent.id } });
    },

    groups: async (parent: Tile) => {
      return dataSource.getRepository(TileGroup)
        .createQueryBuilder('tg')
        .innerJoin('tg.tiles', 't', 't.id = :tileId', { tileId: parent.id })
        .getMany();
    },

    dependencies: async (parent: Tile) => {
      return dataSource.getRepository(Tile).find({
        where: { id: parent.id },
        relations: ['dependencies', 'dependencies.sourceTile'],
      }).then(t => t[0]?.dependencies || []);
    },

    dependentTiles: async (parent: Tile) => {
      return dataSource.getRepository(Tile).find({
        where: { id: parent.id },
        relations: ['dependentTiles', 'dependentTiles.targetTile'],
      }).then(t => t[0]?.dependentTiles || []);
    },
  },
};

export const tileGroupResolvers = {
  Query: {
    tileGroup: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(TileGroup).findOne({
        where: { id },
        relations: ['tiles'],
      });
    },

    tileGroups: async (_: unknown, { projectId }: { projectId: string }) => {
      return dataSource.getRepository(TileGroup).find({
        where: { projectId },
        relations: ['tiles'],
      });
    },
  },

  Mutation: {
    createTileGroup: async (_: unknown, { input }: { input: { projectId: string; name: string; color?: string } }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      await checkProjectAccess(input.projectId, context.userId);

      const group = dataSource.getRepository(TileGroup).create({
        projectId: input.projectId,
        name: input.name,
        color: input.color || '#3b82f6',
      });

      return dataSource.getRepository(TileGroup).save(group);
    },

    updateTileGroup: async (_: unknown, { id, input }: { id: string; input: { name?: string; color?: string } }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const group = await dataSource.getRepository(TileGroup).findOne({ where: { id } });
      if (!group) {
        throw new GraphQLError('Tile group not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(group.projectId, context.userId);

      if (input.name) group.name = input.name;
      if (input.color) group.color = input.color;

      return dataSource.getRepository(TileGroup).save(group);
    },

    deleteTileGroup: async (_: unknown, { id }: { id: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const group = await dataSource.getRepository(TileGroup).findOne({ where: { id } });
      if (!group) {
        throw new GraphQLError('Tile group not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(group.projectId, context.userId);

      await dataSource.getRepository(TileGroup).delete(id);
      return true;
    },

    addTileToGroup: async (_: unknown, { tileId, groupId }: { tileId: string; groupId: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const tile = await dataSource.getRepository(Tile).findOne({ where: { id: tileId } });
      if (!tile) {
        throw new GraphQLError('Tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const group = await dataSource.getRepository(TileGroup).findOne({
        where: { id: groupId },
        relations: ['tiles'],
      });
      if (!group) {
        throw new GraphQLError('Tile group not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(tile.projectId, context.userId);

      if (!group.tiles) {
        group.tiles = [];
      }

      const alreadyInGroup = group.tiles.some(t => t.id === tileId);
      if (!alreadyInGroup) {
        group.tiles.push(tile);
        await dataSource.getRepository(TileGroup).save(group);
      }

      return dataSource.getRepository(Tile).findOne({
        where: { id: tileId },
        relations: ['groups'],
      });
    },

    removeTileFromGroup: async (_: unknown, { tileId, groupId }: { tileId: string; groupId: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const tile = await dataSource.getRepository(Tile).findOne({ where: { id: tileId } });
      if (!tile) {
        throw new GraphQLError('Tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(tile.projectId, context.userId);

      const group = await dataSource.getRepository(TileGroup).findOne({
        where: { id: groupId },
        relations: ['tiles'],
      });

      if (group && group.tiles) {
        group.tiles = group.tiles.filter(t => t.id !== tileId);
        await dataSource.getRepository(TileGroup).save(group);
      }

      return dataSource.getRepository(Tile).findOne({
        where: { id: tileId },
        relations: ['groups'],
      });
    },
  },

  TileGroup: {
    project: async (parent: TileGroup) => {
      return dataSource.getRepository(Project).findOne({ where: { id: parent.projectId } });
    },

    tiles: async (parent: TileGroup) => {
      return dataSource.getRepository(TileGroup)
        .createQueryBuilder('tg')
        .innerJoinAndSelect('tg.tiles', 't')
        .where('tg.id = :groupId', { groupId: parent.id })
        .getMany()
        .then(results => results[0]?.tiles || []);
    },
  },
};

export const dependencyResolvers = {
  Query: {
    dependency: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(Dependency).findOne({
        where: { id },
        relations: ['sourceTile', 'targetTile'],
      });
    },

    dependencies: async (_: unknown, { projectId }: { projectId: string }) => {
      return dataSource.getRepository(Dependency)
        .createQueryBuilder('dep')
        .innerJoin('dep.sourceTile', 'source')
        .where('source.project_id = :projectId', { projectId })
        .getMany();
    },
  },

  Mutation: {
    createDependency: async (_: unknown, { input }: { input: { sourceTileId: string; targetTileId: string; type: string } }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const sourceTile = await dataSource.getRepository(Tile).findOne({ where: { id: input.sourceTileId } });
      if (!sourceTile) {
        throw new GraphQLError('Source tile not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(sourceTile.projectId, context.userId);

      const dependency = dataSource.getRepository(Dependency).create({
        sourceTileId: input.sourceTileId,
        targetTileId: input.targetTileId,
        type: input.type as 'blocks' | 'blocked_by' | 'relates_to',
      });

      const saved = await dataSource.getRepository(Dependency).save(dependency);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: sourceTile.projectId,
        actorId: context.userId,
        entityType: 'dependency',
        entityId: saved.id,
        action: 'created',
        changes: { new: { sourceTileId: input.sourceTileId, targetTileId: input.targetTileId, type: input.type } },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      return dataSource.getRepository(Dependency).findOne({
        where: { id: saved.id },
        relations: ['sourceTile', 'targetTile'],
      });
    },

    deleteDependency: async (_: unknown, { id }: { id: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const dependency = await dataSource.getRepository(Dependency).findOne({
        where: { id },
        relations: ['sourceTile'],
      });
      if (!dependency) {
        throw new GraphQLError('Dependency not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      await checkProjectAccess(dependency.sourceTile.projectId, context.userId);

      await dataSource.getRepository(Dependency).delete(id);
      return true;
    },
  },

  Dependency: {
    sourceTile: async (parent: Dependency) => {
      return dataSource.getRepository(Tile).findOne({ where: { id: parent.sourceTileId } });
    },

    targetTile: async (parent: Dependency) => {
      return dataSource.getRepository(Tile).findOne({ where: { id: parent.targetTileId } });
    },
  },
};
