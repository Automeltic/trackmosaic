export const TILE_COLORS = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#22c55e', // green
  '#f59e0b', // amber
  '#a855f7', // purple
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
  '#6366f1', // indigo
  '#84cc16', // lime
] as const;

export const DEFAULT_BOARD_CONFIG = {
  gridSize: 20,
  snapToGrid: true,
  showDependencies: true,
  defaultTileWidth: 200,
  defaultTileHeight: 150,
  backgroundColor: '#1a1a2e',
} as const;

export const DEFAULT_TILE_CONFIG = {
  width: 200,
  height: 150,
  color: TILE_COLORS[0],
  status: 'todo' as const,
  priority: 0,
};

export const VALIDATION_RULES = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  passwordMinLength: 8,
  tileTitleMaxLength: 255,
  teamNameMaxLength: 100,
  projectNameMaxLength: 100,
};

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const WEBSOCKET_EVENTS = {
  // Client -> Server
  JOIN_PROJECT: 'join_project',
  LEAVE_PROJECT: 'leave_project',
  TILE_CREATE: 'tile_create',
  TILE_UPDATE: 'tile_update',
  TILE_DELETE: 'tile_delete',
  TILE_MOVE: 'tile_move',
  TILE_RESIZE: 'tile_resize',
  TILE_DEPENDENCY_CREATE: 'tile_dependency_create',
  TILE_DEPENDENCY_DELETE: 'tile_dependency_delete',
  PRESENCE_UPDATE: 'presence_update',
  ACTIVITY_START: 'activity_start',
  ACTIVITY_END: 'activity_end',

  // Server -> Client
  TILE_CREATED: 'tile_created',
  TILE_UPDATED: 'tile_updated',
  TILE_DELETED: 'tile_deleted',
  TILE_MOVED: 'tile_moved',
  TILE_RESIZED: 'tile_resized',
  TILE_DEPENDENCY_CREATED: 'tile_dependency_created',
  TILE_DEPENDENCY_DELETED: 'tile_dependency_deleted',
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  PRESENCE_CHANGED: 'presence_changed',
  ACTIVITY_CHANGED: 'activity_changed',
  ERROR: 'error',
} as const;

export const INTEGRATION_SERVICES = ['github', 'slack', 'jira'] as const;

export const TEAM_ROLES = ['owner', 'admin', 'member'] as const;

export const ACTIVITY_ACTIONS = ['created', 'updated', 'deleted', 'moved', 'resized'] as const;

export const AI_SUGGESTION_TYPES = ['priority', 'resource_allocation', 'dependency_analysis'] as const;
