/**
 * Notification Adapter Interface
 * Send notifications about significant events
 */

export interface NotificationPayload {
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  recipients: string[];
  metadata?: Record<string, unknown>;
}

export interface INotificationAdapter {
  readonly name: string;

  send(payload: NotificationPayload): Promise<void>;

  sendBatch(payloads: NotificationPayload[]): Promise<void>;
}

// Default console implementation
export class ConsoleNotificationAdapter implements INotificationAdapter {
  readonly name = 'console';

  async send(payload: NotificationPayload): Promise<void> {
    console.info('[Notification]', {
      title: payload.title,
      message: payload.message,
      severity: payload.severity,
      recipients: payload.recipients,
    });
  }

  async sendBatch(payloads: NotificationPayload[]): Promise<void> {
    for (const payload of payloads) {
      await this.send(payload);
    }
  }
}

// Webhook implementation
export class WebhookNotificationAdapter implements INotificationAdapter {
  readonly name = 'webhook';

  constructor(private webhookUrl: string) {}

  async send(payload: NotificationPayload): Promise<void> {
    try {
      await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      console.error('Failed to send webhook notification:', error);
    }
  }

  async sendBatch(payloads: NotificationPayload[]): Promise<void> {
    await Promise.allSettled(payloads.map((p) => this.send(p)));
  }
}
