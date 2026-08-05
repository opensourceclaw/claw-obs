import type { Alert } from "./types.js";
import type { Notifier, NotifierResult, WebhookNotifierConfig } from "./notifiers.js";
/**
 * Webhook Notifier
 * Sends alert notifications to generic HTTP endpoints
 */
export declare class WebhookNotifier implements Notifier {
    private config;
    constructor(config: WebhookNotifierConfig);
    /**
     * Format alert as webhook payload
     */
    private formatPayload;
    send(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    sendResolved(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    test(recipients: string[]): Promise<boolean>;
    /**
     * Get the webhook URL for configuration
     */
    getUrl(): string;
}
