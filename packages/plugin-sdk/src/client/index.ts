import axios, { AxiosInstance, AxiosError } from 'axios';
import { PluginConfig, PluginContext, TileEvent, OAuthConfig, PluginMetadata } from '../types';

export class PluginClient {
  private apiClient: AxiosInstance;
  private wsClient: WebSocket | null = null;
  private eventHandlers: Map<string, Set<(event: TileEvent) => void>> = new Map();
  private context: PluginContext;
  private config: PluginConfig;

  constructor(config: PluginConfig, context: PluginContext) {
    this.config = config;
    this.context = context;

    this.apiClient = axios.create({
      baseURL: context.apiUrl,
      headers: {
        Authorization: `Bearer ${context.token}`,
        'Content-Type': 'application/json',
      },
    });

    this.apiClient.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          console.error('Plugin: Unauthorized - token may be expired');
        }
        return Promise.reject(error);
      }
    );
  }

  async getTiles(): Promise<Record<string, unknown>[]> {
    const response = await this.apiClient.get(`/projects/${this.context.projectId}/tiles`);
    return response.data.data || [];
  }

  async getTile(tileId: string): Promise<Record<string, unknown>> {
    const response = await this.apiClient.get(`/projects/${this.context.projectId}/tiles/${tileId}`);
    return response.data;
  }

  async createTile(data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const response = await this.apiClient.post(`/projects/${this.context.projectId}/tiles`, data);
    return response.data;
  }

  async updateTile(tileId: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const response = await this.apiClient.patch(`/projects/${this.context.projectId}/tiles/${tileId}`, data);
    return response.data;
  }

  async deleteTile(tileId: string): Promise<void> {
    await this.apiClient.delete(`/projects/${this.context.projectId}/tiles/${tileId}`);
  }

  async moveTile(tileId: string, positionX: number, positionY: number): Promise<void> {
    await this.apiClient.post(`/projects/${this.context.projectId}/tiles/${tileId}/move`, {
      positionX,
      positionY,
    });
  }

  async resizeTile(tileId: string, width: number, height: number): Promise<void> {
    await this.apiClient.post(`/projects/${this.context.projectId}/tiles/${tileId}/resize`, {
      width,
      height,
    });
  }

  async getActivityLogs(limit = 50): Promise<Record<string, unknown>[]> {
    const response = await this.apiClient.get(`/projects/${this.context.projectId}/activity`, {
      params: { limit },
    });
    return response.data.data || [];
  }

  on(event: string, handler: (event: TileEvent) => void): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);

    return () => {
      this.eventHandlers.get(event)?.delete(handler);
    };
  }

  off(event: string, handler: (event: TileEvent) => void): void {
    this.eventHandlers.get(event)?.delete(handler);
  }

  connectWebSocket(): void {
    if (this.wsClient?.readyState === WebSocket.OPEN) {
      return;
    }

    this.wsClient = new WebSocket(this.context.wsUrl);

    this.wsClient.onopen = () => {
      console.log('Plugin WebSocket connected');
      this.wsClient?.send(JSON.stringify({
        type: 'plugin_auth',
        token: this.context.token,
        pluginName: this.config.name,
      }));
    };

    this.wsClient.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as TileEvent;
        const handlers = this.eventHandlers.get(data.type);
        if (handlers) {
          handlers.forEach((handler) => handler(data));
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.wsClient.onclose = () => {
      console.log('Plugin WebSocket disconnected');
      setTimeout(() => this.connectWebSocket(), 5000);
    };

    this.wsClient.onerror = (error) => {
      console.error('Plugin WebSocket error:', error);
    };
  }

  disconnectWebSocket(): void {
    if (this.wsClient) {
      this.wsClient.close();
      this.wsClient = null;
    }
  }

  async callExternalApi<T>(
    url: string,
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
    data?: Record<string, unknown>
  ): Promise<T> {
    const response = await this.apiClient.request<T>({
      url,
      method,
      data,
    });
    return response.data;
  }

  getContext(): PluginContext {
    return { ...this.context };
  }

  getConfig(): PluginConfig {
    return { ...this.config };
  }
}

export class OAuthHandler {
  private config: OAuthConfig;
  private redirectUri: string;
  private state: string;

  constructor(config: OAuthConfig, redirectUri: string) {
    this.config = config;
    this.redirectUri = redirectUri;
    this.state = this.generateState();
  }

  private generateState(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  getAuthorizationUrl(): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: this.config.scopes.join(' '),
      state: this.state,
    });

    return `${this.config.authorizationUrl}?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresIn?: number;
  }> {
    const response = await axios.post(this.config.tokenUrl, {
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: this.redirectUri,
    });

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresIn?: number;
  }> {
    const response = await axios.post(this.config.tokenUrl, {
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
    };
  }
}

export function createPluginManifest(metadata: PluginMetadata): PluginMetadata {
  return {
    ...metadata,
  };
}

export { PluginClient as default };
