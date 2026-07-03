// claw-obs - Slack Notifier
// v1.2.0 - Alert System

import type { Alert } from "./types.js";
import type { Notifier, NotifierResult, SlackNotifierConfig } from "./notifiers.js";

/**
 * Slack Notifier
 * Sends alert notifications to Slack channels
 */
export class SlackNotifier implements Notifier {
  private config: SlackNotifierConfig;
  private defaultHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };

  constructor(config: SlackNotifierConfig) {
    this.config = config;
  }

  /**
   * Format alert as Slack block
   */
  private formatSlackMessage(alert: Alert): object {
    const severityColors: Record<string, string> = {
      critical: "#dc3545",
      high: "#fd7e14",
      medium: "#ffc107",
      low: "#0dcaf0",
    };

    const severityEmoji: Record<string, string> = {
      critical: "🔴",
      high: "🟠",
      medium: "🟡",
      low: "🔵",
    };

    const color = severityColors[alert.severity] || "#6c757d";
    const emoji = severityEmoji[alert.severity] || "⚪";

    const blocks = [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `${emoji} ${alert.ruleName}`,
        },
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Severity:*\n${alert.severity}`,
          },
          {
            type: "mrkdwn",
            text: `*Status:*\n${alert.status}`,
          },
        ],
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Value:*\n${alert.value}`,
          },
          {
            type: "mrkdwn",
            text: `*Threshold:*\n${alert.threshold}`,
          },
        ],
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Started: ${new Date(alert.startedAt).toLocaleString()}`,
          },
        ],
      },
    ];

    if (alert.condition) {
      blocks.push({
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Condition:*\n${alert.condition.metric} ${alert.condition.operator} ${alert.condition.threshold}`,
        },
      });
    }

    return {
      attachments: [
        {
          color,
          blocks,
        },
      ],
      ...(this.config.username && { username: this.config.username }),
      ...(this.config.iconEmoji && { icon_emoji: this.config.iconEmoji }),
    };
  }

  async send(alert: Alert, recipients: string[]): Promise<NotifierResult> {
    const payload = this.formatSlackMessage(alert);

    // If recipients are specified, include them in the payload
    // (Slack doesn't support direct DMs via webhook, so we use channel)
    const channel = this.config.defaultChannel;

    try {
      const response = await fetch(this.config.webhookUrl, {
        method: "POST",
        headers: this.defaultHeaders,
        body: JSON.stringify({
          ...payload,
          ...(channel && { channel }),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          success: false,
          error: `Slack API error: ${response.status} - ${errorText}`,
        };
      }

      return {
        success: true,
        message: `Alert sent to Slack${channel ? ` channel ${channel}` : ""}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async sendResolved(alert: Alert, recipients: string[]): Promise<NotifierResult> {
    const resolvedAlert = { 
      ...alert, 
      status: "resolved" as const,
      ruleName: `✅ ${alert.ruleName} (Resolved)`,
    };
    return this.send(resolvedAlert, recipients);
  }

  async test(recipients: string[]): Promise<boolean> {
    const testAlert: Alert = {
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
