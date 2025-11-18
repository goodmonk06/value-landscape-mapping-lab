/**
 * Analytics Adapter Interface
 * Send events to analytics platforms
 */

export interface AnalyticsEvent {
  eventName: string;
  userId?: string;
  properties: Record<string, unknown>;
  timestamp?: Date;
}

export interface IAnalyticsAdapter {
  readonly name: string;

  track(event: AnalyticsEvent): Promise<void>;

  trackBatch(events: AnalyticsEvent[]): Promise<void>;

  identify(userId: string, traits: Record<string, unknown>): Promise<void>;
}

// Console implementation for development
export class ConsoleAnalyticsAdapter implements IAnalyticsAdapter {
  readonly name = 'console';

  async track(event: AnalyticsEvent): Promise<void> {
    console.info('[Analytics]', {
      event: event.eventName,
      user: event.userId,
      properties: event.properties,
      timestamp: event.timestamp || new Date(),
    });
  }

  async trackBatch(events: AnalyticsEvent[]): Promise<void> {
    events.forEach((e) => this.track(e));
  }

  async identify(userId: string, traits: Record<string, unknown>): Promise<void> {
    console.info('[Analytics] Identify', { userId, traits });
  }
}
