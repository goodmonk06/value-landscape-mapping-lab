import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { dimensionsRoutes } from './routes/dimensions';
import { profilesRoutes } from './routes/profiles';
import { projectionsRoutes } from './routes/projections';

const prisma = new PrismaClient();
const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
  },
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

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Register routes
fastify.register(dimensionsRoutes, { prefix: '/api/dimensions' });
fastify.register(profilesRoutes, { prefix: '/api/profiles' });
fastify.register(projectionsRoutes, { prefix: '/api/projections' });

// Graceful shutdown
const gracefulShutdown = async () => {
  fastify.log.info('Shutting down gracefully...');
  await prisma.$disconnect();
  await fastify.close();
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
    fastify.log.info(`Server listening on ${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

// Type augmentation for Fastify
declare module 'fastify' {
  interface FastifyRequest {
    prisma: PrismaClient;
  }
}
