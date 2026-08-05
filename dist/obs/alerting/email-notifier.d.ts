import type { Alert } from "./types.js";
import type { Notifier, NotifierResult, EmailNotifierConfig } from "./notifiers.js";
/**
 * Email Notifier
 * Sends alert notifications via SMTP
 */
export declare class EmailNotifier implements Notifier {
    private config;
    private transport?;
    constructor(config: EmailNotifierConfig);
    /**
     * Initialize the SMTP transport
     */
    private getTransport;
    /**
     * Format alert as email content
     */
    private formatAlert;
    send(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    sendResolved(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    test(recipients: string[]): Promise<boolean>;
}
