import { io, Socket } from 'socket.io-client';
import { store } from '../store';

const WEBSOCKET_EVENTS = {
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

let socket: Socket | null = null;

interface TileData {
  id?: string;
  projectId?: string;
  title?: string;
  description?: string;
  status?: string;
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

interface TileMoveData {
  id: string;
  positionX: number;
  positionY: number;
}

interface TileResizeData {
  id: string;
  width: number;
  height: number;
}

interface PresenceData {
  cursor?: { x: number; y: number };
  activeTileId?: string;
}

export function initializeSocket(token: string): Socket {
  if (socket?.connected) {
    return socket;
  }

  socket = io({
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('Socket connected');
    store.dispatch({ type: 'socket/connected' });
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
    store.dispatch({ type: 'socket/disconnected' });
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
    store.dispatch({ type: 'socket/error', payload: error.message });
  });

  socket.on(WEBSOCKET_EVENTS.ERROR, (data: { message: string }) => {
    console.error('Socket error:', data.message);
  });

  socket.on(WEBSOCKET_EVENTS.TILE_CREATED, (tile: TileData) => {
    store.dispatch({ type: 'tiles/tileCreated', payload: tile });
  });

  socket.on(WEBSOCKET_EVENTS.TILE_UPDATED, (tile: TileData) => {
    store.dispatch({ type: 'tiles/tileUpdated', payload: tile });
  });

  socket.on(WEBSOCKET_EVENTS.TILE_DELETED, ({ id }: { id: string }) => {
    store.dispatch({ type: 'tiles/tileDeleted', payload: { id } });
  });

  socket.on(WEBSOCKET_EVENTS.TILE_MOVED, (data: TileMoveData) => {
    store.dispatch({ type: 'tiles/tileMoved', payload: data });
  });

  socket.on(WEBSOCKET_EVENTS.TILE_RESIZED, (data: TileResizeData) => {
    store.dispatch({ type: 'tiles/tileResized', payload: data });
  });

  socket.on(WEBSOCKET_EVENTS.USER_JOINED, (user: { id: string; displayName: string }) => {
    store.dispatch({ type: 'presence/userJoined', payload: user });
  });

  socket.on(WEBSOCKET_EVENTS.USER_LEFT, ({ id }: { id: string }) => {
    store.dispatch({ type: 'presence/userLeft', payload: { id } });
  });

  socket.on(WEBSOCKET_EVENTS.PRESENCE_CHANGED, (users: Array<{ id: string; displayName: string; cursor?: { x: number; y: number }; activeTileId?: string }>) => {
    store.dispatch({ type: 'presence/setUsers', payload: users });
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinProject(projectId: string): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.JOIN_PROJECT, { projectId });
  }
}

export function leaveProject(projectId: string): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.LEAVE_PROJECT, { projectId });
  }
}

export function emitTileCreate(data: TileData): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.TILE_CREATE, data);
  }
}

export function emitTileUpdate(id: string, updates: Partial<TileData>): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.TILE_UPDATE, { id, updates });
  }
}

export function emitTileDelete(tileId: string): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.TILE_DELETE, { tileId });
  }
}

export function emitTileMove(id: string, positionX: number, positionY: number): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.TILE_MOVE, { id, positionX, positionY });
  }
}

export function emitTileResize(id: string, width: number, height: number): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.TILE_RESIZE, { id, width, height });
  }
}

export function emitPresenceUpdate(data: PresenceData): void {
  if (socket?.connected) {
    socket.emit(WEBSOCKET_EVENTS.PRESENCE_UPDATE, data);
  }
}
