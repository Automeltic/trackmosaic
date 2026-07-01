export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  members?: TeamMember[];
}

export interface TeamMember {
  userId: string;
  teamId: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: Date;
  user?: User;
}

export interface Project {
  id: string;
  teamId: string;
  name: string;
  description?: string;
  boardConfig: BoardConfig;
  createdAt: Date;
  updatedAt: Date;
  tiles?: Tile[];
  tileGroups?: TileGroup[];
  integrations?: Integration[];
}

export interface BoardConfig {
  gridSize: number;
  snapToGrid: boolean;
  showDependencies: boolean;
  defaultTileWidth: number;
  defaultTileHeight: number;
  backgroundColor: string;
}

export type TileStatus = 'todo' | 'in_progress' | 'done';
export type DependencyType = 'blocks' | 'blocked_by' | 'relates_to';

export interface Tile {
  id: string;
  projectId: string;
  parentTileId?: string;
  title: string;
  description?: string;
  status: TileStatus;
  priority: number;
  color: string;
  assigneeId?: string;
  dueDate?: Date;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  assignee?: User;
  dependencies?: Dependency[];
  dependentTiles?: Dependency[];
  groupIds?: string[];
}

export interface TileGroup {
  id: string;
  projectId: string;
  name: string;
  color: string;
  createdAt: Date;
  tileIds?: string[];
}

export interface Dependency {
  id: string;
  sourceTileId: string;
  targetTileId: string;
  type: DependencyType;
  createdAt: Date;
  sourceTile?: Tile;
  targetTile?: Tile;
}

export interface Integration {
  id: string;
  projectId: string;
  service: 'github' | 'slack' | 'jira';
  config: IntegrationConfig;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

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

export interface ActivityLog {
  id: string;
  projectId: string;
  actorId?: string;
  entityType: 'tile' | 'project' | 'group' | 'dependency';
  entityId: string;
  action: 'created' | 'updated' | 'deleted' | 'moved' | 'resized';
  changes?: {
    old?: Record<string, unknown>;
    new?: Record<string, unknown>;
  };
  createdAt: Date;
  actor?: User;
}

export interface AISuggestion {
  id: string;
  projectId: string;
  type: 'priority' | 'resource_allocation' | 'dependency_analysis';
  tileId?: string;
  message: string;
  data: Record<string, unknown>;
  createdAt: Date;
}

export interface CreateUserInput {
  email: string;
  password: string;
  displayName: string;
}

export interface CreateTeamInput {
  name: string;
  description?: string;
}

export interface CreateProjectInput {
  teamId: string;
  name: string;
  description?: string;
  boardConfig?: Partial<BoardConfig>;
}

export interface CreateTileInput {
  projectId: string;
  parentTileId?: string;
  title: string;
  description?: string;
  status?: TileStatus;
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

export interface UpdateTileInput {
  title?: string;
  description?: string;
  status?: TileStatus;
  priority?: number;
  color?: string;
  assigneeId?: string;
  dueDate?: string;
  positionX?: number;
  positionY?: number;
  width?: number;
  height?: number;
  metadata?: Record<string, unknown>;
}

export interface MoveTileInput {
  positionX: number;
  positionY: number;
}

export interface ResizeTileInput {
  width: number;
  height: number;
}

export interface CreateDependencyInput {
  sourceTileId: string;
  targetTileId: string;
  type: DependencyType;
}

export interface CreateTileGroupInput {
  projectId: string;
  name: string;
  color?: string;
}

export interface CreateIntegrationInput {
  projectId: string;
  service: 'github' | 'slack' | 'jira';
  config: IntegrationConfig;
}
