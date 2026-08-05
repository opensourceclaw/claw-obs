"use strict";
// claw-obs - Webhook Notifier
// v1.2.0 - Alert System
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookNotifier = void 0;
/**
 * Webhook Notifier
 * Sends alert notifications to generic HTTP endpoints
 */
class WebhookNotifier {
    config;
    constructor(config) {
        this.config = {
            method: config.method || "POST",
            headers: {
                "Content-Type": "application/json",
                ...config.headers,
            },
            ...config,
        };
    }
    /**
     * Format alert as webhook payload
     */
    formatPayload(alert, event) {
        return {
            event,
            alert: {
                id: alert.id,
                ruleId: alert.ruleId,
                ruleName: alert.ruleName,
                status: alert.status,
                severity: alert.severity,
                value: alert.value,
                threshold: alert.threshold,
                condition: alert.condition,
                startedAt: alert.startedAt,
                resolvedAt: alert.resolvedAt,
                labels: alert.labels,
            },
            timestamp: Date.now(),
        };
    }
    async send(alert, recipients) {
        const payload = this.formatPayload(alert, "firing");
        try {
            const response = await fetch(this.config.url, {
                method: this.config.method,
                headers: this.config.headers,
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                const errorText = await response.text();
                return {
                    success: false,
                    error: `Webhook error: ${response.status} - ${errorText}`,
                };
            }
            return {
                success: true,
                message: `Webhook sent to ${this.config.url}`,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : String(error),
            };
        }
    }
    async sendResolved(alert, recipients) {
        const payload = this.formatPayload(alert, "resolved");
        try {
            const response = await fetch(this.config.url, {
                method: this.config.method,
                headers: this.config.headers,
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                const errorText = await response.text();
                return {
                    success: false,
                    error: `Webhook error: ${response.status} - ${errorText}`,
                };
            }
            return {
                success: true,
                message: `Resolved webhook sent to ${this.config.url}`,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : String(error),
            };
        }
    }
    async test(recipients) {
        const testAlert = {
            id: "test-alert",
            ruleId: "test-rule",
            ruleName: "Test Alert",
            status: "firing",
            severity: "medium",
            value: 0,
            threshold: 0,
            condition: { metric: "custom", operator: "gt", threshold: 0, window: 0 },
            startedAt: Date.now(),
        };
        const result = await this.send(testAlert, recipients);
        return result.success;
    }
    /**
     * Get the webhook URL for configuration
     */
    getUrl() {
        return this.config.url;
    }
}
exports.WebhookNotifier = WebhookNotifier;
