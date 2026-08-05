import type { Alert } from "./types.js";
/**
 * Notifier interface
 * All notification channels must implement this interface
 */
export interface Notifier {
    /**
     * Send alert notification
     */
    send(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    /**
     * Send resolved alert notification
     */
    sendResolved?(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    /**
     * Test the notifier configuration
     */
    test?(recipients: string[]): Promise<boolean>;
}
/**
 * Notifier result
 */
export interface NotifierResult {
    success: boolean;
    message?: string;
    error?: string;
}
/**
 * Email notifier configuration
 */
export interface EmailNotifierConfig {
    smtp: {
        host: string;
        port: number;
        secure: boolean;
        auth: {
            user: string;
            pass: string;
        };
    };
    from: string;
    defaultRecipients?: string[];
}
/**
 * Slack notifier configuration
 */
export interface SlackNotifierConfig {
    webhookUrl: string;
    defaultChannel?: string;
    defaultRecipients?: string[];
    username?: string;
    iconEmoji?: string;
}
/**
 * Webhook notifier configuration
 */
export interface WebhookNotifierConfig {
    url: string;
    method?: "GET" | "POST" | "PUT";
    headers?: Record<string, string>;
    defaultRecipients?: string[];
}
