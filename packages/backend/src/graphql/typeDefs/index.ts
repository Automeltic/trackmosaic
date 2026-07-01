export const typeDefs = `#graphql
  scalar DateTime
  scalar JSON

  enum TileStatus {
    todo
    in_progress
    done
  }

  enum DependencyType {
    blocks
    blocked_by
    relates_to
  }

  enum TeamRole {
    owner
    admin
    member
  }

  enum ActivityAction {
    created
    updated
    deleted
    moved
    resized
  }

  type User {
    id: ID!
    email: String!
    displayName: String!
    avatarUrl: String
    createdAt: DateTime!
    updatedAt: DateTime!
    assignedTiles: [Tile!]!
    teamMemberships: [TeamMember!]!
  }

  type Team {
    id: ID!
    name: String!
    description: String
    createdAt: DateTime!
    members: [TeamMember!]!
    projects: [Project!]!
  }

  type TeamMember {
    userId: ID!
    teamId: ID!
    role: TeamRole!
    joinedAt: DateTime!
    user: User!
    team: Team!
  }

  type BoardConfig {
    gridSize: Int!
    snapToGrid: Boolean!
    showDependencies: Boolean!
    defaultTileWidth: Int!
    defaultTileHeight: Int!
    backgroundColor: String!
  }

  type Project {
    id: ID!
    teamId: ID!
    name: String!
    description: String
    boardConfig: BoardConfig!
    createdAt: DateTime!
    updatedAt: DateTime!
    team: Team!
    tiles: [Tile!]!
    tileGroups: [TileGroup!]!
    integrations: [Integration!]!
    activityLogs(first: Int, after: String): ActivityLogConnection!
  }

  type Tile {
    id: ID!
    projectId: ID!
    parentTileId: ID
    title: String!
    description: String
    status: TileStatus!
    priority: Int!
    color: String!
    assigneeId: ID
    dueDate: String
    positionX: Float!
    positionY: Float!
    width: Float!
    height: Float!
    metadata: JSON!
    createdAt: DateTime!
    updatedAt: DateTime!
    assignee: User
    project: Project!
    parentTile: Tile
    subTiles: [Tile!]!
    groups: [TileGroup!]!
    dependencies: [Dependency!]!
    dependentTiles: [Dependency!]!
  }

  type TileGroup {
    id: ID!
    projectId: ID!
    name: String!
    color: String!
    createdAt: DateTime!
    project: Project!
    tiles: [Tile!]!
  }

  type Dependency {
    id: ID!
    sourceTileId: ID!
    targetTileId: ID!
    type: DependencyType!
    createdAt: DateTime!
    sourceTile: Tile!
    targetTile: Tile!
  }

  type Integration {
    id: ID!
    projectId: ID!
    service: String!
    config: JSON!
    enabled: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
    project: Project!
  }

  type ActivityLog {
    id: ID!
    projectId: ID!
    actorId: ID
    entityType: String!
    entityId: ID!
    action: ActivityAction!
    changes: JSON
    createdAt: DateTime!
    actor: User
    project: Project!
  }

  type ActivityLogConnection {
    edges: [ActivityLogEdge!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type ActivityLogEdge {
    node: ActivityLog!
    cursor: String!
  }

  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    startCursor: String
    endCursor: String
  }

  type AISuggestion {
    id: ID!
    projectId: ID!
    type: String!
    tileId: ID
    message: String!
    data: JSON!
    createdAt: DateTime!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input CreateUserInput {
    email: String!
    password: String!
    displayName: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateTeamInput {
    name: String!
    description: String
  }

  input UpdateTeamInput {
    name: String
    description: String
  }

  input CreateProjectInput {
    teamId: ID!
    name: String!
    description: String
    boardConfig: BoardConfigInput
  }

  input UpdateProjectInput {
    name: String
    description: String
    boardConfig: BoardConfigInput
  }

  input BoardConfigInput {
    gridSize: Int
    snapToGrid: Boolean
    showDependencies: Boolean
    defaultTileWidth: Int
    defaultTileHeight: Int
    backgroundColor: String
  }

  input CreateTileInput {
    projectId: ID!
    parentTileId: ID
    title: String!
    description: String
    status: TileStatus
    priority: Int
    color: String
    assigneeId: ID
    dueDate: String
    positionX: Float!
    positionY: Float!
    width: Float
    height: Float
    metadata: JSON
  }

  input UpdateTileInput {
    title: String
    description: String
    status: TileStatus
    priority: Int
    color: String
    assigneeId: ID
    dueDate: String
    parentTileId: ID
    metadata: JSON
  }

  input MoveTileInput {
    positionX: Float!
    positionY: Float!
  }

  input ResizeTileInput {
    width: Float!
    height: Float!
  }

  input CreateTileGroupInput {
    projectId: ID!
    name: String!
    color: String
  }

  input UpdateTileGroupInput {
    name: String
    color: String
  }

  input CreateDependencyInput {
    sourceTileId: ID!
    targetTileId: ID!
    type: DependencyType!
  }

  input CreateIntegrationInput {
    projectId: ID!
    service: String!
    config: JSON!
  }

  input UpdateIntegrationInput {
    config: JSON
    enabled: Boolean
  }

  input AddTeamMemberInput {
    teamId: ID!
    email: String!
    role: TeamRole
  }

  input UpdateTeamMemberInput {
    role: TeamRole
  }

  input TileFilterInput {
    status: TileStatus
    priority: Int
    assigneeId: ID
    color: String
    search: String
  }

  type Query {
    me: User

    user(id: ID!): User
    users: [User!]!

    team(id: ID!): Team
    teams: [Team!]!
    myTeams: [Team!]!

    project(id: ID!): Project
    projects(teamId: ID): [Project!]!

    tile(id: ID!): Tile
    tiles(projectId: ID!, filter: TileFilterInput): [Tile!]!

    tileGroup(id: ID!): TileGroup
    tileGroups(projectId: ID!): [TileGroup!]!

    dependency(id: ID!): Dependency
    dependencies(projectId: ID!): [Dependency!]!

    integration(id: ID!): Integration
    integrations(projectId: ID!): [Integration!]!

    activityLogs(projectId: ID!, first: Int, after: String): ActivityLogConnection!

    aiSuggestions(projectId: ID!): [AISuggestion!]!

    searchTiles(projectId: ID!, query: String!): [Tile!]!
  }

  type Mutation {
    register(input: CreateUserInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!

    createTeam(input: CreateTeamInput!): Team!
    updateTeam(id: ID!, input: UpdateTeamInput!): Team!
    deleteTeam(id: ID!): Boolean!

    addTeamMember(input: AddTeamMemberInput!): TeamMember!
    updateTeamMember(teamId: ID!, userId: ID!, input: UpdateTeamMemberInput!): TeamMember!
    removeTeamMember(teamId: ID!, userId: ID!): Boolean!

    createProject(input: CreateProjectInput!): Project!
    updateProject(id: ID!, input: UpdateProjectInput!): Project!
    deleteProject(id: ID!): Boolean!

    createTile(input: CreateTileInput!): Tile!
    updateTile(id: ID!, input: UpdateTileInput!): Tile!
    deleteTile(id: ID!): Boolean!
    moveTile(id: ID!, input: MoveTileInput!): Tile!
    resizeTile(id: ID!, input: ResizeTileInput!): Tile!

    createTileGroup(input: CreateTileGroupInput!): TileGroup!
    updateTileGroup(id: ID!, input: UpdateTileGroupInput!): TileGroup!
    deleteTileGroup(id: ID!): Boolean!
    addTileToGroup(tileId: ID!, groupId: ID!): Tile!
    removeTileFromGroup(tileId: ID!, groupId: ID!): Tile!

    createDependency(input: CreateDependencyInput!): Dependency!
    deleteDependency(id: ID!): Boolean!

    createIntegration(input: CreateIntegrationInput!): Integration!
    updateIntegration(id: ID!, input: UpdateIntegrationInput!): Integration!
    deleteIntegration(id: ID!): Boolean!

    requestAISuggestions(projectId: ID!): [AISuggestion!]!
  }
`;
