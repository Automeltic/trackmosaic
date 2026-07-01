export interface PluginConfig {
  name: string;
  version: string;
  description?: string;
  permissions: string[];
}

export interface PluginContext {
  projectId: string;
  userId: string;
  apiUrl: string;
  wsUrl: string;
  token: string;
}

export interface TileEvent {
  type: 'tile.created' | 'tile.updated' | 'tile.deleted' | 'tile.moved' | 'tile.resized';
  tileId: string;
  projectId: string;
  userId: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export interface WebhookPayload {
  event: string;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  authorizationUrl: string;
  tokenUrl: string;
  scopes: string[];
}

export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  repository?: string;
  homepage?: string;
}
