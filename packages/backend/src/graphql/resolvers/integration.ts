import { dataSource } from '../../db/data-source';
import { Integration } from '../../db/entities/Integration';
import { Project } from '../../db/entities/Project';
import { Tile } from '../../db/entities/Tile';
import { Dependency } from '../../db/entities/Dependency';
import { TeamMember } from '../../db/entities/TeamMember';
import { config } from '../../config';
import { GraphQLError } from 'graphql';

interface CreateIntegrationInput {
  projectId: string;
  service: 'github' | 'slack' | 'jira';
  config: Record<string, unknown>;
}

interface UpdateIntegrationInput {
  config?: Record<string, unknown>;
  enabled?: boolean;
}

interface AISuggestion {
  id: string;
  projectId: string;
  type: string;
  tileId?: string;
  message: string;
  data: Record<string, unknown>;
  createdAt: Date;
}

export const integrationResolvers = {
  Query: {
    integration: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(Integration).findOne({
        where: { id },
        relations: ['project'],
      });
    },

    integrations: async (_: unknown, { projectId }: { projectId: string }) => {
      return dataSource.getRepository(Integration).find({
        where: { projectId },
      });
    },
  },

  Mutation: {
    createIntegration: async (_: unknown, { input }: { input: CreateIntegrationInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const project = await dataSource.getRepository(Project).findOne({ where: { id: input.projectId } });
      if (!project) {
        throw new GraphQLError('Project not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: project.teamId, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to manage integrations', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const integration = dataSource.getRepository(Integration).create({
        projectId: input.projectId,
        service: input.service,
        config: input.config as Integration['config'],
        enabled: true,
      });

      return dataSource.getRepository(Integration).save(integration);
    },

    updateIntegration: async (_: unknown, { id, input }: { id: string; input: UpdateIntegrationInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const integration = await dataSource.getRepository(Integration).findOne({
        where: { id },
        relations: ['project'],
      });
      if (!integration) {
        throw new GraphQLError('Integration not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: integration.project.teamId, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to manage integrations', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      if (input.config !== undefined) {
        integration.config = { ...integration.config, ...input.config };
      }
      if (input.enabled !== undefined) {
        integration.enabled = input.enabled;
      }

      return dataSource.getRepository(Integration).save(integration);
    },

    deleteIntegration: async (_: unknown, { id }: { id: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const integration = await dataSource.getRepository(Integration).findOne({
        where: { id },
        relations: ['project'],
      });
      if (!integration) {
        throw new GraphQLError('Integration not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: integration.project.teamId, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to manage integrations', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      await dataSource.getRepository(Integration).delete(id);
      return true;
    },
  },

  Integration: {
    project: async (parent: Integration) => {
      return dataSource.getRepository(Project).findOne({ where: { id: parent.projectId } });
    },
  },
};

export const aiResolvers = {
  Query: {
    aiSuggestions: async (_: unknown, { projectId }: { projectId: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const project = await dataSource.getRepository(Project).findOne({ where: { id: projectId } });
      if (!project) {
        throw new GraphQLError('Project not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: project.teamId, userId: context.userId },
      });

      if (!membership) {
        throw new GraphQLError('Not authorized to access this project', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const tiles = await dataSource.getRepository(Tile).find({ where: { projectId } });
      const dependencies = await dataSource.getRepository(Dependency).createQueryBuilder('dep')
        .innerJoin('dep.sourceTile', 'source')
        .where('source.project_id = :projectId', { projectId })
        .getMany();

      const suggestions: AISuggestion[] = [];

      const inProgressTiles = tiles.filter(t => t.status === 'in_progress');
      if (inProgressTiles.length === 0 && tiles.length > 0) {
        suggestions.push({
          id: `suggestion-${projectId}-start`,
          projectId,
          type: 'priority',
          message: 'No tasks are currently in progress. Consider starting one to move the project forward.',
          data: { suggestedTileIds: tiles.filter(t => t.status === 'todo').slice(0, 3).map(t => t.id) },
          createdAt: new Date(),
        });
      }

      const blockedTiles = tiles.filter(t => {
        return dependencies.some(d => d.sourceTileId === t.id && d.type === 'blocked_by');
      });

      if (blockedTiles.length > 0) {
        suggestions.push({
          id: `suggestion-${projectId}-blocked`,
          projectId,
          type: 'dependency_analysis',
          message: `${blockedTiles.length} task(s) are blocked by dependencies. Resolving these could unlock progress.`,
          data: { blockedTileIds: blockedTiles.map(t => t.id) },
          createdAt: new Date(),
        });
      }

      const highPriorityInProgress = inProgressTiles.filter(t => t.priority >= 7);
      if (highPriorityInProgress.length > 1) {
        suggestions.push({
          id: `suggestion-${projectId}-focus`,
          projectId,
          type: 'resource_allocation',
          message: 'Multiple high-priority tasks are in progress. Consider completing one before starting another.',
          data: { tileIds: highPriorityInProgress.map(t => t.id) },
          createdAt: new Date(),
        });
      }

      const todoTiles = tiles.filter(t => t.status === 'todo');
      const sortedByPriority = [...todoTiles].sort((a, b) => b.priority - a.priority);

      if (sortedByPriority.length > 5) {
        const suggestedOrder = sortedByPriority.slice(0, 5).map(t => t.id);
        suggestions.push({
          id: `suggestion-${projectId}-order`,
          projectId,
          type: 'priority',
          message: 'Suggested priority order for next tasks based on current dependencies and priority levels.',
          data: { suggestedTileIds: suggestedOrder },
          createdAt: new Date(),
        });
      }

      return suggestions;
    },
  },

  Mutation: {
    requestAISuggestions: async (_: unknown, { projectId }: { projectId: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const project = await dataSource.getRepository(Project).findOne({ where: { id: projectId } });
      if (!project) {
        throw new GraphQLError('Project not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: project.teamId, userId: context.userId },
      });

      if (!membership) {
        throw new GraphQLError('Not authorized to access this project', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      try {
        const response = await fetch(`${config.aiEngine.url}/api/analyze`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.aiEngine.apiKey}`,
          },
          body: JSON.stringify({
            projectId,
            tiles: await dataSource.getRepository(Tile).find({ where: { projectId } }),
            dependencies: await dataSource.getRepository(Dependency).createQueryBuilder('dep')
              .innerJoin('dep.sourceTile', 'source')
              .where('source.project_id = :projectId', { projectId })
              .getMany(),
          }),
        });

        if (response.ok) {
          const data = await response.json() as { suggestions?: AISuggestion[] };
          return data.suggestions || [];
        }
      } catch {
        // AI engine not available, return local suggestions
      }

      const tiles = await dataSource.getRepository(Tile).find({ where: { projectId } });
      const dependencies = await dataSource.getRepository(Dependency).createQueryBuilder('dep')
        .innerJoin('dep.sourceTile', 'source')
        .where('source.project_id = :projectId', { projectId })
        .getMany();

      const suggestions: AISuggestion[] = [];

      const todoTiles = tiles.filter(t => t.status === 'todo');
      if (todoTiles.length > 0) {
        const sortedByPriority = [...todoTiles].sort((a, b) => b.priority - a.priority);
        suggestions.push({
          id: `suggestion-${projectId}-local-${Date.now()}`,
          projectId,
          type: 'priority',
          message: 'Based on current priorities, consider working on these tasks next.',
          data: { suggestedTileIds: sortedByPriority.slice(0, 3).map(t => t.id) },
          createdAt: new Date(),
        });
      }

      return suggestions;
    },
  },
};
