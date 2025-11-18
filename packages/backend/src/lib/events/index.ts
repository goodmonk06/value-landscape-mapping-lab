import { PrismaClient } from '@prisma/client';
import { logger } from '../logger';

/**
 * Domain Event System
 * For tracking and responding to significant domain events
 */

export type DomainEventType =
  | 'community.created'
  | 'community.updated'
  | 'community.archived'
  | 'dimension.created'
  | 'profile.created'
  | 'profile.updated'
  | 'projection.generated'
  | 'cluster.detected'
  | 'snapshot.created'
  | 'job.started'
  | 'job.completed'
  | 'job.failed';

export interface DomainEventData {
  type: DomainEventType;
  aggregateId: string;
  payload: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export type EventHandler = (event: DomainEventData) => Promise<void> | void;

class EventBus {
  private handlers: Map<DomainEventType, EventHandler[]> = new Map();

  on(eventType: DomainEventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType) || [];
    handlers.push(handler);
    this.handlers.set(eventType, handlers);
    logger.debug({ eventType }, 'Event handler registered');
  }

  async emit(event: DomainEventData): Promise<void> {
    logger.info({ event: event.type, aggregateId: event.aggregateId }, 'Domain event emitted');

    const handlers = this.handlers.get(event.type) || [];
    await Promise.allSettled(
      handlers.map((handler) =>
        Promise.resolve(handler(event)).catch((error) =>
          logger.error({ err: error, event: event.type }, 'Event handler error')
        )
      )
    );
  }
}

export const eventBus = new EventBus();

/**
 * Persist event to database
 */
export async function persistEvent(prisma: PrismaClient, event: DomainEventData): Promise<void> {
  await prisma.domainEvent.create({
    data: {
      eventType: event.type,
      aggregateId: event.aggregateId,
      payload: JSON.stringify(event.payload),
      metadata: event.metadata ? JSON.stringify(event.metadata) : null,
    },
  });
}

/**
 * Helper to emit and persist an event
 */
export async function publishEvent(
  prisma: PrismaClient,
  event: DomainEventData
): Promise<void> {
  await Promise.all([eventBus.emit(event), persistEvent(prisma, event)]);
}

// Example event handlers
eventBus.on('community.created', async (event) => {
  logger.info({ communityId: event.aggregateId }, 'New community created');
});

eventBus.on('cluster.detected', async (event) => {
  logger.info(
    { clusterCount: event.payload.clusterCount },
    'Clusters detected in community'
  );
});

eventBus.on('projection.generated', async (event) => {
  logger.info(
    {
      projectionId: event.aggregateId,
      technique: event.payload.technique,
    },
    'Projection generated'
  );
});
