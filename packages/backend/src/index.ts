import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { dimensionsRoutes } from './routes/dimensions';
import { profilesRoutes } from './routes/profiles';
import { projectionsRoutes } from './routes/projections';
import { communitiesRoutes } from './routes/communities';
import { clustersRoutes } from './routes/clusters';
import { errorHandler } from './lib/errors';
import { logger } from './lib/logger';
import { metrics } from './lib/metrics';

const prisma = new PrismaClient();
const fastify = Fastify({
  logger,
  disableRequestLogging: false,
});

// Register CORS
fastify.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
});

// Add Prisma to request context
fastify.decorateRequest('prisma', null);
fastify.addHook('onRequest', async (request) => {
  request.prisma = prisma;
});

// Request timing and metrics
fastify.addHook('onRequest', async (request) => {
  request.requestStartTime = Date.now();
});

fastify.addHook('onResponse', async (request, reply) => {
  const duration = Date.now() - (request.requestStartTime || Date.now());
  metrics.recordTiming('http_request', {
    method: request.method,
    route: request.routeOptions?.url || request.url,
    status: reply.statusCode,
  }, duration);
  metrics.recordCounter('http_requests_total', {
    method: request.method,
    status: reply.statusCode,
  });
});

// Error handler
fastify.setErrorHandler(errorHandler);

// Health check
fastify.get('/health', async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: 'connected',
    };
  } catch (error) {
    logger.error({ err: error }, 'Health check failed');
    return {
      status: 'degraded',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
    };
  }
});

// Register routes
fastify.register(communitiesRoutes, { prefix: '/api/communities' });
fastify.register(dimensionsRoutes, { prefix: '/api/dimensions' });
fastify.register(profilesRoutes, { prefix: '/api/profiles' });
fastify.register(projectionsRoutes, { prefix: '/api/projections' });
fastify.register(clustersRoutes, { prefix: '/api/clusters' });

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Shutting down gracefully...');
  await prisma.$disconnect();
  await fastify.close();
  logger.info('Shutdown complete');
  process.exit(0);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.BACKEND_PORT || '3001', 10);
    const host = process.env.BACKEND_HOST || '0.0.0.0';

    await fastify.listen({ port, host });
    logger.info({ port, host }, 'Server listening');
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    process.exit(1);
  }
};

start();

// Type augmentation for Fastify
declare module 'fastify' {
  interface FastifyRequest {
    prisma: PrismaClient;
    requestStartTime?: number;
  }
}
