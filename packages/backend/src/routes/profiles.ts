import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

const createProfileSchema = z.object({
  memberId: z.string(),
  communityId: z.string(),
  scores: z.record(z.string(), z.number().min(0).max(10)),
});

const listProfilesSchema = z.object({
  communityId: z.string(),
});

type CreateProfileBody = z.infer<typeof createProfileSchema>;
type ListProfilesQuery = z.infer<typeof listProfilesSchema>;

export async function profilesRoutes(fastify: FastifyInstance) {
  // Create or update a member's value profile
  fastify.post<{ Body: CreateProfileBody }>(
    '/',
    async (request: FastifyRequest<{ Body: CreateProfileBody }>, reply: FastifyReply) => {
      const validation = createProfileSchema.safeParse(request.body);

      if (!validation.success) {
        return reply.code(400).send({ error: validation.error.errors });
      }

      const { memberId, communityId, scores } = validation.data;

      // Verify all dimension keys exist
      const dimensions = await request.prisma.valueDimension.findMany({
        where: { communityId },
      });

      const validKeys = new Set(dimensions.map(d => d.key));
      const invalidKeys = Object.keys(scores).filter(key => !validKeys.has(key));

      if (invalidKeys.length > 0) {
        return reply.code(400).send({
          error: `Invalid dimension keys: ${invalidKeys.join(', ')}`,
        });
      }

      const profile = await request.prisma.memberValueProfile.upsert({
        where: {
          communityId_memberId: {
            communityId,
            memberId,
          },
        },
        create: {
          memberId,
          communityId,
          scoresJson: JSON.stringify(scores),
        },
        update: {
          scoresJson: JSON.stringify(scores),
        },
      });

      return reply.code(201).send({
        ...profile,
        scores: JSON.parse(profile.scoresJson),
      });
    }
  );

  // List all profiles for a community
  fastify.get<{ Querystring: ListProfilesQuery }>(
    '/',
    async (request: FastifyRequest<{ Querystring: ListProfilesQuery }>, reply: FastifyReply) => {
      const validation = listProfilesSchema.safeParse(request.query);

      if (!validation.success) {
        return reply.code(400).send({ error: validation.error.errors });
      }

      const { communityId } = validation.data;

      const profiles = await request.prisma.memberValueProfile.findMany({
        where: { communityId },
        orderBy: { createdAt: 'asc' },
      });

      return reply.send(
        profiles.map(p => ({
          ...p,
          scores: JSON.parse(p.scoresJson),
        }))
      );
    }
  );

  // Get a specific member's profile
  fastify.get<{ Params: { memberId: string }; Querystring: { communityId: string } }>(
    '/:memberId',
    async (
      request: FastifyRequest<{ Params: { memberId: string }; Querystring: { communityId: string } }>,
      reply: FastifyReply
    ) => {
      const { memberId } = request.params;
      const { communityId } = request.query;

      if (!communityId) {
        return reply.code(400).send({ error: 'communityId query parameter is required' });
      }

      const profile = await request.prisma.memberValueProfile.findUnique({
        where: {
          communityId_memberId: {
            communityId,
            memberId,
          },
        },
      });

      if (!profile) {
        return reply.code(404).send({ error: 'Profile not found' });
      }

      return reply.send({
        ...profile,
        scores: JSON.parse(profile.scoresJson),
      });
    }
  );
}
