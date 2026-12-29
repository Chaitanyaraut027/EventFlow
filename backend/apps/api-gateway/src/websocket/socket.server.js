import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let io = null;

export function initSocketServer(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    try {
      const payload = jwt.verify(token, env.JWT_SECRET);
      socket.user = { id: payload.sub, role: payload.role };
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('subscribe:event', (eventId) => {
      if (typeof eventId === 'string' && eventId.length > 0) {
        socket.join(`event:${eventId}`);
      }
    });

    socket.on('unsubscribe:event', (eventId) => {
      if (typeof eventId === 'string' && eventId.length > 0) {
        socket.leave(`event:${eventId}`);
      }
    });

    socket.on('disconnect', () => {
      logger.debug({ userId: socket.user?.id }, 'Socket disconnected');
    });
  });

  return io;
}

export function emitAvailabilityUpdate(eventId, payload) {
  if (io) {
    io.to(`event:${eventId}`).emit('availability:updated', payload);
  }
}
