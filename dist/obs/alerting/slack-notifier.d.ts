import type { Alert } from "./types.js";
import type { Notifier, NotifierResult, SlackNotifierConfig } from "./notifiers.js";
/**
 * Slack Notifier
 * Sends alert notifications to Slack channels
 */
export declare class SlackNotifier implements Notifier {
    private config;
    private defaultHeaders;
    constructor(config: SlackNotifierConfig);
    /**
     * Format alert as Slack block
     */
    private formatSlackMessage;
    send(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    sendResolved(alert: Alert, recipients: string[]): Promise<NotifierResult>;
    test(recipients: string[]): Promise<boolean>;
}
