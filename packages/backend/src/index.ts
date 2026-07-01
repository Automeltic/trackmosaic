import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { makeExecutableSchema } from '@graphql-tools/schema';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { config } from './config';
import { dataSource } from './db/data-source';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { initializeSocketIO } from './socket';
import { authMiddleware, AuthenticatedRequest } from './middleware/auth';
import webhookRoutes from './routes/webhooks';
import uploadRoutes from './routes/upload';
import jwt from 'jsonwebtoken';
import { GraphQLError } from 'graphql';

const JWT_SECRET = config.jwt.secret;

interface Context {
  userId?: string;
}

async function main() {
  await dataSource.initialize();
  console.log('Database connected');

  const app = express();
  const httpServer = createServer(app);

  const schema = makeExecutableSchema({ typeDefs, resolvers });

  const apolloServer = new ApolloServer<Context>({
    schema,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
  });

  await apolloServer.start();

  app.use(cors({ origin: config.cors.origin, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  const limiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later' },
  });
  app.use(limiter);

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/webhooks', webhookRoutes);
  app.use('/api/upload', uploadRoutes);

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }): Promise<Context> => {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
          return {};
        }

        const parts = authHeader.split(' ');
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
          return {};
        }

        const token = parts[1];

        try {
          const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
          return { userId: decoded.userId };
        } catch {
          return {};
        }
      },
    })
  );

  initializeSocketIO(httpServer);

  await new Promise<void>((resolve) => httpServer.listen(config.port, () => resolve()));
  console.log(`Server running at http://localhost:${config.port}`);
  console.log(`GraphQL endpoint: http://localhost:${config.port}/graphql`);
  console.log(`WebSocket endpoint: ws://localhost:${config.port}`);
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
