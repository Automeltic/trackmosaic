import { WebhookPayload } from '../types';

export interface WebhookHandler {
  (payload: WebhookPayload): Promise<void> | void;
}

export interface WebhookConfig {
  secret: string;
  handlers: Map<string, WebhookHandler>;
}

export class WebhookReceiver {
  private handlers: Map<string, WebhookHandler> = new Map();
  private secret: string;

  constructor(secret: string) {
    this.secret = secret;
  }

  verifySignature(payload: string, signature: string): boolean {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', this.secret)
      .update(payload)
      .digest('hex');

    return signature === `sha256=${expectedSignature}`;
  }

  registerHandler(event: string, handler: WebhookHandler): void {
    this.handlers.set(event, handler);
  }

  unregisterHandler(event: string): void {
    this.handlers.delete(event);
  }

  async handleRequest(
    event: string,
    payload: WebhookPayload,
    signature?: string,
    rawBody?: string
  ): Promise<void> {
    if (signature && rawBody) {
      if (!this.verifySignature(rawBody, signature)) {
        throw new Error('Invalid webhook signature');
      }
    }

    const handler = this.handlers.get(event);
    if (handler) {
      await handler(payload);
    } else {
      console.warn(`No handler registered for event: ${event}`);
    }
  }

  getRegisteredEvents(): string[] {
    return Array.from(this.handlers.keys());
  }
}

export function parseGitHubWebhook(body: Record<string, unknown>, headers: Record<string, string>): WebhookPayload {
  const event = headers['x-github-event'] || 'unknown';
  const delivery = headers['x-github-delivery'] || '';

  return {
    event: `github.${event}`,
    timestamp: new Date().toISOString(),
    data: {
      delivery,
      ...body,
    },
  };
}

export function parseSlackWebhook(body: Record<string, unknown>): WebhookPayload {
  const type = body.type || 'unknown';

  return {
    event: `slack.${type}`,
    timestamp: new Date().toISOString(),
    data: body,
  };
}

export function parseJiraWebhook(body: Record<string, unknown>): WebhookPayload {
  const webhookEvent = body.webhookEvent || 'unknown';

  return {
    event: `jira.${webhookEvent}`,
    timestamp: new Date().toISOString(),
    data: body,
  };
}
