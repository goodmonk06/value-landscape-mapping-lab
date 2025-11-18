import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { ProjectionService } from '../services/projection-service';

const createProjectionSchema = z.object({
  communityId: z.string(),
  technique: z.enum(['pca', 'tsne', 'umap', 'mock']),
  dimensions: z.literal(2).or(z.literal(3)).default(2),
});

const listProjectionsSchema = z.object({
  communityId: z.string(),
  technique: z.enum(['pca', 'tsne', 'umap', 'mock']).optional(),
});

type CreateProjectionBody = z.infer<typeof createProjectionSchema>;
type ListProjectionsQuery = z.infer<typeof listProjectionsSchema>;

export async function projectionsRoutes(fastify: FastifyInstance) {
  const projectionService = new ProjectionService();

  // Create a new projection
  fastify.post<{ Body: CreateProjectionBody }>(
    '/',
    async (request: FastifyRequest<{ Body: CreateProjectionBody }>, reply: FastifyReply) => {
      const validation = createProjectionSchema.safeParse(request.body);

      if (!validation.success) {
        return reply.code(400).send({ error: validation.error.errors });
      }

      const { communityId, technique, dimensions } = validation.data;

      // Fetch all profiles for the community
      const profiles = await request.prisma.memberValueProfile.findMany({
        where: { communityId },
      });

      if (profiles.length === 0) {
        return reply.code(400).send({ error: 'No profiles found for this community' });
      }

      // Get dimension keys
      const dimensionDocs = await request.prisma.valueDimension.findMany({
        where: { communityId },
      });

      const dimensionKeys = dimensionDocs.map(d => d.key);

      // Prepare data for projection
      const data = profiles.map(p => {
        const scores = JSON.parse(p.scoresJson);
        return {
          memberId: p.memberId,
          vector: dimensionKeys.map(key => scores[key] || 0),
        };
      });

      // Compute projection
      const result = projectionService.project(data, technique, dimensions);

      // Store projection
      const projection = await request.prisma.landscapeProjection.create({
        data: {
          communityId,
          technique,
          coordinatesJson: JSON.stringify(result.coordinates),
          metadata: JSON.stringify(result.metadata),
        },
      });

      return reply.code(201).send({
        ...projection,
        coordinates: result.coordinates,
        metadata: result.metadata,
      });
    }
  );

  // List projections for a community
  fastify.get<{ Querystring: ListProjectionsQuery }>(
    '/',
    async (request: FastifyRequest<{ Querystring: ListProjectionsQuery }>, reply: FastifyReply) => {
      const validation = listProjectionsSchema.safeParse(request.query);

      if (!validation.success) {
        return reply.code(400).send({ error: validation.error.errors });
      }

      const { communityId, technique } = validation.data;

      const projections = await request.prisma.landscapeProjection.findMany({
        where: {
          communityId,
          ...(technique && { technique }),
        },
        orderBy: { createdAt: 'desc' },
      });

      return reply.send(
        projections.map(p => ({
          ...p,
          coordinates: JSON.parse(p.coordinatesJson),
          metadata: p.metadata ? JSON.parse(p.metadata) : null,
        }))
      );
    }
  );

  // Get latest projection for a community
  fastify.get<{ Querystring: { communityId: string; technique?: string } }>(
    '/latest',
    async (
      request: FastifyRequest<{ Querystring: { communityId: string; technique?: string } }>,
      reply: FastifyReply
    ) => {
      const { communityId, technique } = request.query;

      if (!communityId) {
        return reply.code(400).send({ error: 'communityId query parameter is required' });
      }

      const projection = await request.prisma.landscapeProjection.findFirst({
        where: {
          communityId,
          ...(technique && { technique }),
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!projection) {
        return reply.code(404).send({ error: 'No projection found' });
      }

      return reply.send({
        ...projection,
        coordinates: JSON.parse(projection.coordinatesJson),
        metadata: projection.metadata ? JSON.parse(projection.metadata) : null,
      });
    }
  );
}
