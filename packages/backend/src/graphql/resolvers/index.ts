import { GraphQLScalarType, Kind } from 'graphql';
import { userResolvers, teamResolvers } from './user';
import { projectResolvers } from './project';
import { tileResolvers, tileGroupResolvers, dependencyResolvers } from './tile';
import { integrationResolvers, aiResolvers } from './integration';

const dateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'ISO-8601 DateTime',
  serialize(value: unknown): string {
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (typeof value === 'string') {
      return value;
    }
    throw new Error('DateTime must be a Date or ISO-8601 string');
  },
  parseValue(value: unknown): Date {
    if (typeof value === 'string') {
      return new Date(value);
    }
    throw new Error('DateTime must be an ISO-8601 string');
  },
  parseLiteral(ast): Date | null {
    if (ast.kind === Kind.STRING) {
      return new Date(ast.value);
    }
    return null;
  },
});

const jsonScalar = new GraphQLScalarType({
  name: 'JSON',
  description: 'JSON object',
  serialize(value: unknown): unknown {
    return value;
  },
  parseValue(value: unknown): unknown {
    return value;
  },
  parseLiteral(ast): unknown {
    if (ast.kind === Kind.STRING) {
      return JSON.parse(ast.value);
    }
    if (ast.kind === Kind.OBJECT) {
      return ast.fields.reduce((acc, field) => {
        acc[field.name.value] = field.value.kind === Kind.STRING
          ? field.value.value
          : field.value.kind === Kind.INT
            ? parseInt(field.value.value, 10)
            : field.value.kind === Kind.FLOAT
              ? parseFloat(field.value.value)
              : field.value.kind === Kind.BOOLEAN
                ? field.value.value
                : field.value.kind === Kind.NULL
                  ? null
                  : field.value.kind === Kind.OBJECT
                    ? jsonScalar.parseLiteral!(field.value)
                    : field.value.kind === Kind.LIST
                      ? field.value.values.map(v => jsonScalar.parseLiteral!(v))
                      : null;
        return acc;
      }, {} as Record<string, unknown>);
    }
    return null;
  },
});

export const resolvers = {
  DateTime: dateTimeScalar,
  JSON: jsonScalar,

  Query: {
    ...userResolvers.Query,
    ...projectResolvers.Query,
    ...tileResolvers.Query,
    ...tileGroupResolvers.Query,
    ...dependencyResolvers.Query,
    ...integrationResolvers.Query,
    ...aiResolvers.Query,
  },

  Mutation: {
    ...userResolvers.Mutation,
    ...teamResolvers.Mutation,
    ...projectResolvers.Mutation,
    ...tileResolvers.Mutation,
    ...tileGroupResolvers.Mutation,
    ...dependencyResolvers.Mutation,
    ...integrationResolvers.Mutation,
    ...aiResolvers.Mutation,
  },

  User: userResolvers.User,
  Team: teamResolvers.Team,
  TeamMember: {
    ...teamResolvers.TeamMember,
  },
  Project: projectResolvers.Project,
  Tile: tileResolvers.Tile,
  TileGroup: tileGroupResolvers.TileGroup,
  Dependency: dependencyResolvers.Dependency,
  Integration: integrationResolvers.Integration,
};
