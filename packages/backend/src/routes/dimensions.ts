import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

const createDimensionSchema = z.object({
  communityId: z.string(),
  key: z.string().regex(/^[a-z0-9_-]+$/, 'Key must be lowercase alphanumeric with hyphens/underscores'),
  name: z.string().min(1),
  descriptionMarkdown: z.string(),
});

const listDimensionsSchema = z.object({
  communityId: z.string(),
});

type CreateDimensionBody = z.infer<typeof createDimensionSchema>;
type ListDimensionsQuery = z.infer<typeof listDimensionsSchema>;

export async function dimensionsRoutes(fastify: FastifyInstance) {
  // Create a new value dimension
  fastify.post<{ Body: CreateDimensionBody }>(
    '/',
    async (request: FastifyRequest<{ Body: CreateDimensionBody }>, reply: FastifyReply) => {
      const validation = createDimensionSchema.safeParse(request.body);

      if (!validation.success) {
        return reply.code(400).send({ error: validation.error.errors });
      }

      const data = validation.data;

      try {
        const dimension = await request.prisma.valueDimension.create({
          data: {
            communityId: data.communityId,
            key: data.key,
            name: data.name,
            descriptionMarkdown: data.descriptionMarkdown,
          },
        });

        return reply.code(201).send(dimension);
      } catch (error: any) {
        if (error.code === 'P2002') {
          return reply.code(409).send({ error: 'Dimension with this key already exists in this community' });
        }
        throw error;
      }
    }
  );

  // List dimensions for a community
  fastify.get<{ Querystring: ListDimensionsQuery }>(
    '/',
    async (request: FastifyRequest<{ Querystring: ListDimensionsQuery }>, reply: FastifyReply) => {
      const validation = listDimensionsSchema.safeParse(request.query);

      if (!validation.success) {
        return reply.code(400).send({ error: validation.error.errors });
      }

      const { communityId } = validation.data;

      const dimensions = await request.prisma.valueDimension.findMany({
        where: { communityId },
        orderBy: { createdAt: 'asc' },
      });

      return reply.send(dimensions);
    }
  );

  // Get a single dimension
  fastify.get<{ Params: { id: string } }>(
    '/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;

      const dimension = await request.prisma.valueDimension.findUnique({
        where: { id },
      });

      if (!dimension) {
        return reply.code(404).send({ error: 'Dimension not found' });
      }

      return reply.send(dimension);
    }
  );
}
