import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dataSource } from '../../db/data-source';
import { User } from '../../db/entities/User';
import { Team } from '../../db/entities/Team';
import { TeamMember } from '../../db/entities/TeamMember';
import { Project } from '../../db/entities/Project';
import { Tile } from '../../db/entities/Tile';
import { TileGroup } from '../../db/entities/TileGroup';
import { Dependency } from '../../db/entities/Dependency';
import { Integration } from '../../db/entities/Integration';
import { ActivityLog } from '../../db/entities/ActivityLog';
import { config } from '../../config';
import { GraphQLError } from 'graphql';
import { validateEmail, validatePassword } from '@trackmosaic/shared';

interface CreateUserInput {
  email: string;
  password: string;
  displayName: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface CreateTeamInput {
  name: string;
  description?: string;
}

interface UpdateTeamInput {
  name?: string;
  description?: string;
}

export const userResolvers = {
  Query: {
    me: async (_: unknown, __: unknown, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }
      const user = await dataSource.getRepository(User).findOne({ where: { id: context.userId } });
      if (!user) {
        throw new GraphQLError('User not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }
      return user;
    },

    user: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(User).findOne({ where: { id } });
    },

    users: async () => {
      return dataSource.getRepository(User).find();
    },
  },

  Mutation: {
    register: async (_: unknown, { input }: { input: CreateUserInput }) => {
      if (!validateEmail(input.email)) {
        throw new GraphQLError('Invalid email format', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const passwordValidation = validatePassword(input.password);
      if (!passwordValidation.valid) {
        throw new GraphQLError(passwordValidation.errors.join(', '), {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const existingUser = await dataSource.getRepository(User).findOne({
        where: { email: input.email },
      });
      if (existingUser) {
        throw new GraphQLError('Email already in use', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);

      const user = dataSource.getRepository(User).create({
        email: input.email,
        passwordHash,
        displayName: input.displayName,
      });

      await dataSource.getRepository(User).save(user);

      const token = jwt.sign({ userId: user.id }, String(config.jwt.secret), {
        expiresIn: 604800,
      });

      return { token, user };
    },

    login: async (_: unknown, { input }: { input: LoginInput }) => {
      const user = await dataSource.getRepository(User).findOne({
        where: { email: input.email },
      });

      if (!user) {
        throw new GraphQLError('Invalid credentials', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const isValidPassword = await bcrypt.compare(input.password, user.passwordHash);
      if (!isValidPassword) {
        throw new GraphQLError('Invalid credentials', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const token = jwt.sign({ userId: user.id }, String(config.jwt.secret), {
        expiresIn: 604800,
      });

      return { token, user };
    },
  },

  User: {
    assignedTiles: async (parent: User) => {
      return dataSource.getRepository(Tile).find({ where: { assigneeId: parent.id } });
    },

    teamMemberships: async (parent: User) => {
      return dataSource.getRepository(TeamMember).find({
        where: { userId: parent.id },
        relations: ['team'],
      });
    },
  },
};

export const teamResolvers = {
  Query: {
    team: async (_: unknown, { id }: { id: string }) => {
      return dataSource.getRepository(Team).findOne({ where: { id } });
    },

    teams: async () => {
      return dataSource.getRepository(Team).find();
    },

    myTeams: async (_: unknown, __: unknown, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const memberships = await dataSource.getRepository(TeamMember).find({
        where: { userId: context.userId },
        relations: ['team'],
      });

      return memberships.map((m) => m.team);
    },
  },

  Mutation: {
    createTeam: async (_: unknown, { input }: { input: CreateTeamInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const queryRunner = dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        const team = queryRunner.manager.create(Team, {
          name: input.name,
          description: input.description,
        });
        await queryRunner.manager.save(team);

        const membership = queryRunner.manager.create(TeamMember, {
          userId: context.userId,
          teamId: team.id,
          role: 'owner',
        });
        await queryRunner.manager.save(membership);

        await queryRunner.commitTransaction();
        return team;
      } catch (error) {
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        await queryRunner.release();
      }
    },

    updateTeam: async (_: unknown, { id, input }: { id: string; input: UpdateTeamInput }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const team = await dataSource.getRepository(Team).findOne({ where: { id } });
      if (!team) {
        throw new GraphQLError('Team not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: id, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to update this team', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      Object.assign(team, input);
      return dataSource.getRepository(Team).save(team);
    },

    deleteTeam: async (_: unknown, { id }: { id: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: id, userId: context.userId },
      });

      if (!membership || membership.role !== 'owner') {
        throw new GraphQLError('Not authorized to delete this team', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      await dataSource.getRepository(Team).delete(id);
      return true;
    },

    addTeamMember: async (_: unknown, { input }: { input: { teamId: string; email: string; role?: string } }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: input.teamId, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to add members', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const user = await dataSource.getRepository(User).findOne({
        where: { email: input.email },
      });

      if (!user) {
        throw new GraphQLError('User not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      const existingMembership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId: input.teamId, userId: user.id },
      });

      if (existingMembership) {
        throw new GraphQLError('User is already a member', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      const newMembership = dataSource.getRepository(TeamMember).create({
        userId: user.id,
        teamId: input.teamId,
        role: (input.role || 'member') as 'owner' | 'admin' | 'member',
      } as TeamMember);

      return dataSource.getRepository(TeamMember).save(newMembership);
    },

    updateTeamMember: async (_: unknown, { teamId, userId, input }: { teamId: string; userId: string; input: { role?: string } }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId, userId: context.userId },
      });

      if (!membership || membership.role !== 'owner') {
        throw new GraphQLError('Not authorized to update members', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const targetMembership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId, userId },
      });

      if (!targetMembership) {
        throw new GraphQLError('Member not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      if (input.role) {
        targetMembership.role = input.role as 'owner' | 'admin' | 'member';
      }

      return dataSource.getRepository(TeamMember).save(targetMembership);
    },

    removeTeamMember: async (_: unknown, { teamId, userId }: { teamId: string; userId: string }, context: { userId?: string }) => {
      if (!context.userId) {
        throw new GraphQLError('Not authenticated', {
          extensions: { code: 'UNAUTHENTICATED' },
        });
      }

      const membership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId, userId: context.userId },
      });

      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        throw new GraphQLError('Not authorized to remove members', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const targetMembership = await dataSource.getRepository(TeamMember).findOne({
        where: { teamId, userId },
      });

      if (!targetMembership) {
        throw new GraphQLError('Member not found', {
          extensions: { code: 'NOT_FOUND' },
        });
      }

      if (targetMembership.role === 'owner') {
        throw new GraphQLError('Cannot remove the owner', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      await dataSource.getRepository(TeamMember).delete({ teamId, userId });
      return true;
    },
  },

  Team: {
    members: async (parent: Team) => {
      return dataSource.getRepository(TeamMember).find({
        where: { teamId: parent.id },
        relations: ['user'],
      });
    },

    projects: async (parent: Team) => {
      return dataSource.getRepository(Project).find({ where: { teamId: parent.id } });
    },
  },

  TeamMember: {
    user: async (parent: TeamMember) => {
      return dataSource.getRepository(User).findOne({ where: { id: parent.userId } });
    },

    team: async (parent: TeamMember) => {
      return dataSource.getRepository(Team).findOne({ where: { id: parent.teamId } });
    },
  },
};
