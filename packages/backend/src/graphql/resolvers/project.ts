import { dataSource } from '../../db/data-source';
import { Project } from '../../db/entities/Project';
import { Team } from '../../db/entities/Team';
import { TeamMember } from '../../db/entities/TeamMember';
import { Tile } from '../../db/entities/Tile';
import { TileGroup } from '../../db/entities/TileGroup';
import { ActivityLog } from '../../db/entities/ActivityLog';
import { Integration } from '../../db/entities/Integration';
import { GraphQLError } from 'graphql';

interface CreateProjectInput {
  teamId: string;
  name: string;
  description?: string;
  boardConfig?: {
    gridSize?: number;
    snapToGrid?: boolean;
    showDependencies?: boolean;
    defaultTileWidth?: number;
    defaultTileHeight?: number;
    backgroundColor?: string;
  };
}

interface UpdateProjectInput {
  name?: string;
  description?: string;
  boardConfig?: {
    gridSize?: number;
    snapToGrid?: boolean;
    showDependencies?: boolean;
    defaultTileWidth?: number;
    defaultTileHeight?: number;
    backgroundColor?: string;
  };
}

export const projectResolvers = {
  Query: {
    project: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(Project).findOne({ where: { id } });
    },

    projects: async (_: unknown, { teamId }: { teamId?: string }) => {
      if (teamId) {
        return dataSource.getRepository(Project).find({ where: { teamId } });
      }
      return dataSource.getRepository(Project).find();
    },
  },

  Mutation: {
    createProject: async (_: unknown, { input }: { input: CreateProjectInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: input.teamId, userId: context.userId },
      });

      if (!membership) {
        throw new GraphQLError('Not authorized to create projects in this team', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const project = dataSource.getRepository(Project).create({
        teamId: input.teamId,
        name: input.name,
        description: input.description,
        boardConfig: input.boardConfig as Project['boardConfig'] || {
          gridSize: 20,
          snapToGrid: true,
          showDependencies: true,
          defaultTileWidth: 200,
          defaultTileHeight: 150,
          backgroundColor: '#1a1a2e',
        },
      });

      const savedProject = await dataSource.getRepository(Project).save(project);

      const activityLog = dataSource.getRepository(ActivityLog).create({
        projectId: savedProject.id,
        actorId: context.userId,
        entityType: 'project',
        entityId: savedProject.id,
        action: 'created',
        changes: { new: { name: savedProject.name } },
      });
      await dataSource.getRepository(ActivityLog).save(activityLog);

      return savedProject;
    },

    updateProject: async (_: unknown, { id, input }: { id: string; input: UpdateProjectInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const project = await dataSource.getRepository(Project).findOne({ where: { id } });
      if (!project) {
        throw new GraphQLError('Project not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: project.teamId, userId: context.userId },
      });

      if (!membership) {
        throw new GraphQLError('Not authorized to update this project', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const oldValues: Record<string, unknown> = {};
      const newValues: Record<string, unknown> = {};

      if (input.name !== undefined) {
        oldValues.name = project.name;
        newValues.name = input.name;
        project.name = input.name;
      }
      if (input.description !== undefined) {
        oldValues.description = project.description;
        newValues.description = input.description;
        project.description = input.description;
      }
      if (input.boardConfig !== undefined) {
        oldValues.boardConfig = project.boardConfig;
        newValues.boardConfig = input.boardConfig;
        project.boardConfig = { ...project.boardConfig, ...input.boardConfig };
      }

      const savedProject = await dataSource.getRepository(Project).save(project);

      if (Object.keys(newValues).length > 0) {
        const activityLog = dataSource.getRepository(ActivityLog).create({
          projectId: savedProject.id,
          actorId: context.userId,
          entityType: 'project',
          entityId: savedProject.id,
          action: 'updated',
          changes: { old: oldValues, new: newValues },
        });
        await dataSource.getRepository(ActivityLog).save(activityLog);
      }

      return savedProject;
    },

    deleteProject: async (_: unknown, { id }: { id: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const project = await dataSource.getRepository(Project).findOne({ where: { id } });
      if (!project) {
        throw new GraphQLError('Project not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: project.teamId, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to delete this project', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      await dataSource.getRepository(Project).delete(id);
      return true;
    },
  },

  Project: {
    team: async (parent: Project) => {
      return dataSource.getRepository(Team).findOne({
        where: { id: parent.teamId },
      });
    },

    tiles: async (parent: Project) => {
      return dataSource.getRepository(Tile).find({ where: { projectId: parent.id } });
    },

    tileGroups: async (parent: Project) => {
      return dataSource.getRepository(TileGroup).find({ where: { projectId: parent.id } });
    },

    integrations: async (parent: Project) => {
      return dataSource.getRepository(Integration).find({ where: { projectId: parent.id } });
    },

    activityLogs: async (parent: Project, { first, after }: { first?: number; after?: string }) => {
      const take = first || 20;
      const skip = after ? 1 : 0;

      const logs = await dataSource.getRepository(ActivityLog).find({
        where: { projectId: parent.id },
        relations: ['actor'],
        order: { createdAt: 'DESC' },
        take,
        skip,
      });

      const totalCount = await dataSource.getRepository(ActivityLog).count({
        where: { projectId: parent.id },
      });

      return {
        edges: logs.map((log, index) => ({
          node: log,
          cursor: Buffer.from(`${parent.id}-${log.id}`).toString('base64'),
        })),
        pageInfo: {
          hasNextPage: logs.length === take,
          hasPreviousPage: skip > 0,
          startCursor: logs[0] ? Buffer.from(`${parent.id}-${logs[0].id}`).toString('base64') : null,
          endCursor: logs[logs.length - 1] ? Buffer.from(`${parent.id}-${logs[logs.length - 1].id}`).toString('base64') : null,
        },
        totalCount,
      };
    },
  },
};
