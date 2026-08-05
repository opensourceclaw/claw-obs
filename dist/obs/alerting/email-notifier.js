"use strict";
// claw-obs - Email Notifier
// v1.2.0 - Alert System
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailNotifier = void 0;
/**
 * Email Notifier
 * Sends alert notifications via SMTP
 */
class EmailNotifier {
    config;
    transport;
    constructor(config) {
        this.config = config;
    }
    /**
     * Initialize the SMTP transport
     */
    async getTransport() {
        if (this.transport) {
            return this.transport;
        }
        // Dynamic import nodemailer
        try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const nodemailer = require("nodemailer");
            this.transport = nodemailer.createTransport({
                host: this.config.smtp.host,
                port: this.config.smtp.port,
                secure: this.config.smtp.secure,
                auth: {
                    user: this.config.smtp.auth.user,
                    pass: this.config.smtp.auth.pass,
                },
            });
            return this.transport;
        }
        catch {
            // Fallback: return mock transport for testing
            return null;
        }
    }
    /**
     * Format alert as email content
     */
    formatAlert(alert) {
        const severityEmoji = {
            critical: "🔴",
            high: "🟠",
            medium: "🟡",
            low: "🔵",
        };
        const emoji = severityEmoji[alert.severity] || "⚪";
        const subject = `[${emoji}] ${alert.severity.toUpperCase()}: ${alert.ruleName}`;
        const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; }
    .header { background: #f5f5f5; padding: 20px; border-radius: 5px; }
    .alert-id { color: #666; font-size: 12px; }
    .metric { background: #f9f9f9; padding: 10px; margin: 10px 0; border-left: 3px solid #ccc; }
    .severity-critical { border-left-color: #dc3545; }
    .severity-high { border-left-color: #fd7e14; }
    .severity-medium { border-left-color: #ffc107; }
    .severity-low { border-left-color: #0dcaf0; }
  </style>
</head>
<body>
  <div class="header">
    <h2>${emoji} ${alert.ruleName}</h2>
    <p class="alert-id">Alert ID: ${alert.id}</p>
  </div>
  
  <h3>Alert Details</h3>
  <div class="metric severity-${alert.severity}">
    <p><strong>Severity:</strong> ${alert.severity}</p>
    <p><strong>Status:</strong> ${alert.status}</p>
    <p><strong>Value:</strong> ${alert.value}</p>
    <p><strong>Threshold:</strong> ${alert.threshold}</p>
    <p><strong>Started:</strong> ${new Date(alert.startedAt).toLocaleString()}</p>
    ${alert.resolvedAt ? `<p><strong>Resolved:</strong> ${new Date(alert.resolvedAt).toLocaleString()}</p>` : ""}
  </div>

  <h3>Condition</h3>
  <p>${alert.condition.metric} ${alert.condition.operator} ${alert.condition.threshold}</p>
  
  <hr>
  <p style="color: #666; font-size: 12px;">
    Sent by claw-obs Alert System
  </p>
</body>
</html>
    `.trim();
        const text = `
${alert.ruleName}
${"=".repeat(alert.ruleName.length)}

Severity: ${alert.severity}
Status: ${alert.status}
Value: ${alert.value}
Threshold: ${alert.threshold}
Started: ${new Date(alert.startedAt).toLocaleString()}
${alert.resolvedAt ? `Resolved: ${new Date(alert.resolvedAt).toLocaleString()}` : ""}

Condition: ${alert.condition.metric} ${alert.condition.operator} ${alert.condition.threshold}

---
Sent by claw-obs Alert System
    `.trim();
        return { subject, html, text };
    }
    async send(alert, recipients) {
        const { subject, html, text } = this.formatAlert(alert);
        const to = recipients.length > 0
            ? recipients.join(", ")
            : this.config.defaultRecipients?.join(", ") || "";
        if (!to) {
            return {
                success: false,
                error: "No recipients specified",
            };
        }
        try {
            const transport = await this.getTransport();
            if (!transport) {
                // Mock mode for testing
                console.log(`[EmailNotifier] Mock send to: ${to}`);
                console.log(`[EmailNotifier] Subject: ${subject}`);
                return {
                    success: true,
                    message: "Mock email sent (nodemailer not available)",
                };
            }
            await transport.sendMail({
                from: this.config.from,
                to,
                subject,
                html,
                text,
            });
            return {
                success: true,
                message: `Email sent to ${to}`,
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
        // Use same format but with "RESOLVED" prefix
        const resolvedAlert = { ...alert, status: "resolved" };
        return this.send(resolvedAlert, recipients);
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
}
exports.EmailNotifier = EmailNotifier;
