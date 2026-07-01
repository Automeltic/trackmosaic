import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { dataSource } from '../db/data-source';
import { Tile } from '../db/entities/Tile';
import { Project } from '../db/entities/Project';
import { User } from '../db/entities/User';
import { TeamMember } from '../db/entities/TeamMember';
import { WEBSOCKET_EVENTS } from '@trackmosaic/shared';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  projectId?: string;
}

interface PresenceUser {
  id: string;
  displayName: string;
  avatarUrl?: string;
  cursor?: { x: number; y: number };
  activeTileId?: string;
}

interface TileUpdate {
  id: string;
  positionX?: number;
  positionY?: number;
  width?: number;
  height?: number;
  title?: string;
  description?: string;
  status?: string;
  priority?: number;
  color?: string;
}

const projectRooms = new Map<string, Set<string>>();
const userPresence = new Map<string, Map<string, PresenceUser>>();

export function initializeSocketIO(httpServer: HTTPServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: config.cors.origin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User ${socket.userId} connected`);

    socket.on(WEBSOCKET_EVENTS.JOIN_PROJECT, async ({ projectId }: { projectId: string }) => {
      try {
        const project = await dataSource.getRepository(Project).findOne({ where: { id: projectId } });
        if (!project) {
          socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Project not found' });
          return;
        }

        const membership = await dataSource.getRepository(TeamMember).findOne({
          where: { teamId: project.teamId, userId: socket.userId },
        });
        if (!membership) {
          socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Not authorized to access this project' });
          return;
        }

        socket.projectId = projectId;
        socket.join(`project:${projectId}`);

        if (!projectRooms.has(projectId)) {
          projectRooms.set(projectId, new Set());
        }
        projectRooms.get(projectId)!.add(socket.id);

        if (!userPresence.has(projectId)) {
          userPresence.set(projectId, new Map());
        }

        const user = await dataSource.getRepository(User).findOne({ where: { id: socket.userId } });
        if (user) {
          const presenceUser: PresenceUser = {
            id: user.id,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
          };
          userPresence.get(projectId)!.set(socket.userId!, presenceUser);

          socket.to(`project:${projectId}`).emit(WEBSOCKET_EVENTS.USER_JOINED, presenceUser);
          socket.emit(WEBSOCKET_EVENTS.PRESENCE_CHANGED, Array.from(userPresence.get(projectId)!.values()));
        }

        const existingTiles = await dataSource.getRepository(Tile).find({ where: { projectId } });
        socket.emit('tiles_loaded', existingTiles);
      } catch (error) {
        console.error('Error joining project:', error);
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Failed to join project' });
      }
    });

    socket.on(WEBSOCKET_EVENTS.LEAVE_PROJECT, ({ projectId }: { projectId: string }) => {
      handleLeaveProject(socket, projectId);
    });

    socket.on(WEBSOCKET_EVENTS.TILE_CREATE, async (data: Partial<Tile>) => {
      if (!socket.projectId) {
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Not in a project' });
        return;
      }

      try {
        const tile = dataSource.getRepository(Tile).create({
          ...data,
          projectId: socket.projectId,
        } as Tile);
        const savedTile = await dataSource.getRepository(Tile).save(tile);

        io.to(`project:${socket.projectId}`).emit(WEBSOCKET_EVENTS.TILE_CREATED, savedTile);
      } catch (error) {
        console.error('Error creating tile:', error);
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Failed to create tile' });
      }
    });

    socket.on(WEBSOCKET_EVENTS.TILE_UPDATE, async (data: { id: string; updates: Partial<TileUpdate> }) => {
      if (!socket.projectId) {
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Not in a project' });
        return;
      }

      try {
        const tile = await dataSource.getRepository(Tile).findOne({ where: { id: data.id } });
        if (!tile) {
          socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Tile not found' });
          return;
        }

        const updates = data.updates;
        if (updates.positionX !== undefined) tile.positionX = updates.positionX;
        if (updates.positionY !== undefined) tile.positionY = updates.positionY;
        if (updates.width !== undefined) tile.width = updates.width;
        if (updates.height !== undefined) tile.height = updates.height;
        if (updates.title !== undefined) tile.title = updates.title;
        if (updates.description !== undefined) tile.description = updates.description;
        if (updates.status !== undefined) tile.status = updates.status as Tile['status'];
        if (updates.priority !== undefined) tile.priority = updates.priority;
        if (updates.color !== undefined) tile.color = updates.color;

        const savedTile = await dataSource.getRepository(Tile).save(tile);

        io.to(`project:${socket.projectId}`).emit(WEBSOCKET_EVENTS.TILE_UPDATED, savedTile);
      } catch (error) {
        console.error('Error updating tile:', error);
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Failed to update tile' });
      }
    });

    socket.on(WEBSOCKET_EVENTS.TILE_DELETE, async ({ tileId }: { tileId: string }) => {
      if (!socket.projectId) {
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Not in a project' });
        return;
      }

      try {
        await dataSource.getRepository(Tile).delete(tileId);
        io.to(`project:${socket.projectId}`).emit(WEBSOCKET_EVENTS.TILE_DELETED, { id: tileId });
      } catch (error) {
        console.error('Error deleting tile:', error);
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Failed to delete tile' });
      }
    });

    socket.on(WEBSOCKET_EVENTS.TILE_MOVE, async (data: { id: string; positionX: number; positionY: number }) => {
      if (!socket.projectId) {
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Not in a project' });
        return;
      }

      try {
        const tile = await dataSource.getRepository(Tile).findOne({ where: { id: data.id } });
        if (!tile) {
          socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Tile not found' });
          return;
        }

        tile.positionX = data.positionX;
        tile.positionY = data.positionY;
        const savedTile = await dataSource.getRepository(Tile).save(tile);

        socket.to(`project:${socket.projectId}`).emit(WEBSOCKET_EVENTS.TILE_MOVED, {
          id: savedTile.id,
          positionX: savedTile.positionX,
          positionY: savedTile.positionY,
        });
      } catch (error) {
        console.error('Error moving tile:', error);
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Failed to move tile' });
      }
    });

    socket.on(WEBSOCKET_EVENTS.TILE_RESIZE, async (data: { id: string; width: number; height: number }) => {
      if (!socket.projectId) {
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Not in a project' });
        return;
      }

      try {
        const tile = await dataSource.getRepository(Tile).findOne({ where: { id: data.id } });
        if (!tile) {
          socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Tile not found' });
          return;
        }

        tile.width = data.width;
        tile.height = data.height;
        const savedTile = await dataSource.getRepository(Tile).save(tile);

        socket.to(`project:${socket.projectId}`).emit(WEBSOCKET_EVENTS.TILE_RESIZED, {
          id: savedTile.id,
          width: savedTile.width,
          height: savedTile.height,
        });
      } catch (error) {
        console.error('Error resizing tile:', error);
        socket.emit(WEBSOCKET_EVENTS.ERROR, { message: 'Failed to resize tile' });
      }
    });

    socket.on(WEBSOCKET_EVENTS.PRESENCE_UPDATE, (data: { cursor?: { x: number; y: number }; activeTileId?: string }) => {
      if (!socket.projectId || !socket.userId) return;

      const presence = userPresence.get(socket.projectId)?.get(socket.userId);
      if (presence) {
        presence.cursor = data.cursor;
        presence.activeTileId = data.activeTileId;
        socket.to(`project:${socket.projectId}`).emit(WEBSOCKET_EVENTS.PRESENCE_CHANGED, Array.from(userPresence.get(socket.projectId)!.values()));
      }
    });

    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected`);
      if (socket.projectId) {
        handleLeaveProject(socket, socket.projectId);
      }
    });
  });

  function handleLeaveProject(socket: AuthenticatedSocket, projectId: string) {
    socket.leave(`project:${projectId}`);

    const room = projectRooms.get(projectId);
    if (room) {
      room.delete(socket.id);
      if (room.size === 0) {
        projectRooms.delete(projectId);
      }
    }

    if (socket.userId && userPresence.has(projectId)) {
      userPresence.get(projectId)!.delete(socket.userId);
      socket.to(`project:${projectId}`).emit(WEBSOCKET_EVENTS.USER_LEFT, { id: socket.userId });
      const remainingUsers = userPresence.get(projectId);
      if (remainingUsers && remainingUsers.size > 0) {
        socket.to(`project:${projectId}`).emit(WEBSOCKET_EVENTS.PRESENCE_CHANGED, Array.from(remainingUsers.values()));
      }
    }

    socket.projectId = undefined;
  }

  return io;
}
