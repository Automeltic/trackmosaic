import jwt from 'jsonwebtoken';
import { config } from '../config';
import { GraphQLError } from 'graphql';

export interface JWTPayload {
  userId: string;
  iat?: number;
  exp?: number;
}

export interface AuthContext {
  userId?: string;
}

export function generateToken(userId: string): string {
  return jwt.sign(
    { userId },
    String(config.jwt.secret),
    { expiresIn: 604800 }
  );
}

export function verifyToken(token: string): JWTPayload {
  try {
    return jwt.verify(token, String(config.jwt.secret)) as JWTPayload;
  } catch {
    throw new GraphQLError('Invalid or expired token', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
}

export function getUserIdFromContext(context: AuthContext): string {
  if (!context.userId) {
    throw new GraphQLError('Not authenticated', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return context.userId;
}
