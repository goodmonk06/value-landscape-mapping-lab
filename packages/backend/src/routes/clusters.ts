import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { NotFoundError, ValidationError } from '../lib/errors';
import { KMeansProvider, DBSCANProvider } from '../services/clustering-service';
import { publishEvent } from '../lib/events';

const detectClustersSchema = z.object({
  projectionId: z.string().uuid(),
  algorithm: z.enum(['kmeans', 'dbscan', 'manual']),
  params: z.object({
    k: z.number().int().positive().optional(),
    eps: z.number().positive().optional(),
    minPoints: z.number().int().positive().optional(),
  }).optional(),
});

const createClusterSchema = z.object({
  communityId: z.string().uuid(),
  projectionId: z.string().uuid().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  memberIds: z.array(z.string()),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

type DetectClustersBody = z.infer<typeof detectClustersSchema>;
type CreateClusterBody = z.infer<typeof createClusterSchema>;

export async function clustersRoutes(fastify: FastifyInstance) {
  // Detect clusters from a projection
  fastify.post<{ Body: DetectClustersBody }>(
    '/detect',
    async (
      request: FastifyRequest<{ Body: DetectClustersBody }>,
      reply: FastifyReply
    ) => {
      const validation = detectClustersSchema.safeParse(request.body);

      if (!validation.success) {
        throw new ValidationError('Invalid cluster detection params', validation.error.errors);
      }

      const { projectionId, algorithm, params = {} } = validation.data;

      // Fetch projection
      const projection = await request.prisma.landscapeProjection.findUnique({
        where: { id: projectionId },
      });

      if (!projection) {
        throw new NotFoundError('Projection', projectionId);
      }

      const coordinates = JSON.parse(projection.coordinatesJson);

      // Run clustering algorithm
      let result;
      if (algorithm === 'kmeans') {
        const provider = new KMeansProvider();
        result = provider.cluster(coordinates, params);
      } else if (algorithm === 'dbscan') {
        const provider = new DBSCANProvider();
        result = provider.cluster(coordinates, params);
      } else {
        throw new ValidationError('Manual clustering not supported via this endpoint');
      }

      // Save clusters to database
      const savedClusters = await Promise.all(
        result.clusters.map((cluster, idx) =>
          request.prisma.valueCluster.create({
            data: {
              communityId: projection.communityId,
              projectionId: projection.id,
              name: `${algorithm.toUpperCase()} Cluster ${idx + 1}`,
              algorithm,
              memberIdsJson: JSON.stringify(cluster.memberIds),
              centroidJson: cluster.centroid
                ? JSON.stringify(cluster.centroid)
                : null,
              metadata: JSON.stringify({
                ...cluster.metadata,
                ...result.metadata,
              }),
              color: this.generateClusterColor(idx),
            },
          })
        )
      );

      await publishEvent(request.prisma, {
        type: 'cluster.detected',
        aggregateId: projection.communityId,
        payload: {
          projectionId,
          algorithm,
          clusterCount: savedClusters.length,
        },
      });

      return reply.code(201).send({
        clusters: savedClusters,
        metadata: result.metadata,
      });
    }
  );

  // Create a manual cluster
  fastify.post<{ Body: CreateClusterBody }>(
    '/',
    async (
      request: FastifyRequest<{ Body: CreateClusterBody }>,
      reply: FastifyReply
    ) => {
      const validation = createClusterSchema.safeParse(request.body);

      if (!validation.success) {
        throw new ValidationError('Invalid cluster data', validation.error.errors);
      }

      const data = validation.data;

      const cluster = await request.prisma.valueCluster.create({
        data: {
          communityId: data.communityId,
          projectionId: data.projectionId,
          name: data.name,
          description: data.description,
          algorithm: 'manual',
          memberIdsJson: JSON.stringify(data.memberIds),
          color: data.color || this.generateClusterColor(0),
        },
      });

      return reply.code(201).send(cluster);
    }
  );

  // List clusters
  fastify.get<{ Querystring: { communityId?: string; projectionId?: string } }>(
    '/',
    async (
      request: FastifyRequest<{
        Querystring: { communityId?: string; projectionId?: string };
      }>,
      reply: FastifyReply
    ) => {
      const { communityId, projectionId } = request.query;

      const clusters = await request.prisma.valueCluster.findMany({
        where: {
          ...(communityId && { communityId }),
          ...(projectionId && { projectionId }),
          isArchived: false,
        },
        orderBy: { createdAt: 'desc' },
      });

      return reply.send(
        clusters.map((c) => ({
          ...c,
          memberIds: JSON.parse(c.memberIdsJson),
          centroid: c.centroidJson ? JSON.parse(c.centroidJson) : null,
          metadata: c.metadata ? JSON.parse(c.metadata) : null,
        }))
      );
    }
  );

  // Get a single cluster
  fastify.get<{ Params: { id: string } }>(
    '/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;

      const cluster = await request.prisma.valueCluster.findUnique({
        where: { id },
      });

      if (!cluster) {
        throw new NotFoundError('Cluster', id);
      }

      return reply.send({
        ...cluster,
        memberIds: JSON.parse(cluster.memberIdsJson),
        centroid: cluster.centroidJson ? JSON.parse(cluster.centroidJson) : null,
        metadata: cluster.metadata ? JSON.parse(cluster.metadata) : null,
      });
    }
  );

  // Update cluster
  fastify.patch<{ Params: { id: string }; Body: Partial<CreateClusterBody> }>(
    '/:id',
    async (
      request: FastifyRequest<{
        Params: { id: string };
        Body: Partial<CreateClusterBody>;
      }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;
      const { name, description, color, memberIds } = request.body;

      const cluster = await request.prisma.valueCluster.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description }),
          ...(color && { color }),
          ...(memberIds && { memberIdsJson: JSON.stringify(memberIds) }),
        },
      });

      return reply.send({
        ...cluster,
        memberIds: JSON.parse(cluster.memberIdsJson),
        centroid: cluster.centroidJson ? JSON.parse(cluster.centroidJson) : null,
        metadata: cluster.metadata ? JSON.parse(cluster.metadata) : null,
      });
    }
  );

  // Archive a cluster
  fastify.delete<{ Params: { id: string } }>(
    '/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;

      await request.prisma.valueCluster.update({
        where: { id },
        data: { isArchived: true },
      });

      return reply.code(204).send();
    }
  );

  // Helper method
  this.generateClusterColor = (index: number): string => {
    const colors = [
      '#3b82f6', // blue
      '#10b981', // green
      '#f59e0b', // amber
      '#ef4444', // red
      '#8b5cf6', // purple
      '#ec4899', // pink
      '#14b8a6', // teal
      '#f97316', // orange
    ];
    return colors[index % colors.length];
  };
}
