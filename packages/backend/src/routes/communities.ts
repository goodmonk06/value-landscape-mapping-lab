import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { NotFoundError, ValidationError } from '../lib/errors';
import { publishEvent } from '../lib/events';

const createCommunitySchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).min(1).max(100),
  settings: z.record(z.unknown()).optional(),
});

const updateCommunitySchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  settings: z.record(z.unknown()).optional(),
  status: z.enum(['active', 'archived']).optional(),
});

type CreateCommunityBody = z.infer<typeof createCommunitySchema>;
type UpdateCommunityBody = z.infer<typeof updateCommunitySchema>;

export async function communitiesRoutes(fastify: FastifyInstance) {
  // Create a new community
  fastify.post<{ Body: CreateCommunityBody }>(
    '/',
    async (request: FastifyRequest<{ Body: CreateCommunityBody }>, reply: FastifyReply) => {
      const validation = createCommunitySchema.safeParse(request.body);

      if (!validation.success) {
        throw new ValidationError('Invalid community data', validation.error.errors);
      }

      const data = validation.data;

      const community = await request.prisma.community.create({
        data: {
          name: data.name,
          description: data.description,
          slug: data.slug,
          settings: data.settings ? JSON.stringify(data.settings) : null,
        },
      });

      await publishEvent(request.prisma, {
        type: 'community.created',
        aggregateId: community.id,
        payload: {
          name: community.name,
          slug: community.slug,
        },
      });

      return reply.code(201).send(community);
    }
  );

  // List all communities
  fastify.get<{ Querystring: { status?: string; limit?: number; offset?: number } }>(
    '/',
    async (
      request: FastifyRequest<{
        Querystring: { status?: string; limit?: number; offset?: number };
      }>,
      reply: FastifyReply
    ) => {
      const { status, limit = 50, offset = 0 } = request.query;

      const communities = await request.prisma.community.findMany({
        where: status ? { status } : undefined,
        take: Math.min(limit, 100),
        skip: offset,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              dimensions: true,
              profiles: true,
              projections: true,
              clusters: true,
            },
          },
        },
      });

      return reply.send(communities);
    }
  );

  // Get a single community
  fastify.get<{ Params: { id: string } }>(
    '/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;

      const community = await request.prisma.community.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              dimensions: true,
              profiles: true,
              projections: true,
              clusters: true,
            },
          },
        },
      });

      if (!community) {
        throw new NotFoundError('Community', id);
      }

      return reply.send(community);
    }
  );

  // Update a community
  fastify.patch<{ Params: { id: string }; Body: UpdateCommunityBody }>(
    '/:id',
    async (
      request: FastifyRequest<{ Params: { id: string }; Body: UpdateCommunityBody }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;
      const validation = updateCommunitySchema.safeParse(request.body);

      if (!validation.success) {
        throw new ValidationError('Invalid update data', validation.error.errors);
      }

      const data = validation.data;

      const community = await request.prisma.community.update({
        where: { id },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.status && { status: data.status }),
          ...(data.settings && { settings: JSON.stringify(data.settings) }),
        },
      });

      await publishEvent(request.prisma, {
        type: 'community.updated',
        aggregateId: community.id,
        payload: { changes: Object.keys(data) },
      });

      return reply.send(community);
    }
  );

  // Get community stats
  fastify.get<{ Params: { id: string } }>(
    '/:id/stats',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;

      const [
        community,
        dimensionCount,
        profileCount,
        projectionCount,
        clusterCount,
        latestProjection,
      ] = await Promise.all([
        request.prisma.community.findUnique({ where: { id } }),
        request.prisma.valueDimension.count({ where: { communityId: id } }),
        request.prisma.memberValueProfile.count({ where: { communityId: id } }),
        request.prisma.landscapeProjection.count({ where: { communityId: id } }),
        request.prisma.valueCluster.count({ where: { communityId: id } }),
        request.prisma.landscapeProjection.findFirst({
          where: { communityId: id },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      if (!community) {
        throw new NotFoundError('Community', id);
      }

      return reply.send({
        community: {
          id: community.id,
          name: community.name,
          status: community.status,
        },
        stats: {
          dimensions: dimensionCount,
          members: profileCount,
          projections: projectionCount,
          clusters: clusterCount,
        },
        latestProjection: latestProjection
          ? {
              id: latestProjection.id,
              technique: latestProjection.technique,
              createdAt: latestProjection.createdAt,
            }
          : null,
      });
    }
  );
}
