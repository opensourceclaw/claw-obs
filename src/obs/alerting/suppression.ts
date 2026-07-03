/**
 * Alert Suppression
 * v1.3.0 - Alert silencing and suppression rules
 */

import { createLogger } from "../core/logger.js";

/**
 * Suppression rule
 */
export interface SuppressionRule {
  /** Unique identifier */
  id: string;
  /** Rule ID to suppress */
  ruleId: string;
  /** Suppression start time */
  startTime: number;
  /** Suppression duration (ms) */
  duration: number;
  /** Reason for suppression */
  reason?: string;
  /** Whether suppression is enabled */
  enabled: boolean;
}

/**
 * Suppression options
 */
export interface SuppressionOptions {
  /** Default suppression duration (ms) */
  defaultDuration?: number;
  /** Max suppressions to track */
  maxSuppressions?: number;
}

/**
 * Suppression check result
 */
export interface SuppressionResult {
  /** Whether alert is suppressed */
  suppressed: boolean;
  /** Matching suppression rule (if any) */
  rule?: SuppressionRule;
  /** Remaining duration (ms) */
  remainingMs?: number;
}

/**
 * Alert Suppression Manager
 * Manages suppression rules and alert silencing
 */
export class AlertSuppression {
  private logger = createLogger("alert-suppression");
  private suppressions: Map<string, SuppressionRule> = new Map();
  private options: Required<SuppressionOptions>;

  constructor(options: SuppressionOptions = {}) {
    this.options = {
      defaultDuration: options.defaultDuration ?? 3600000, // 1 hour
      maxSuppressions: options.maxSuppressions ?? 1000,
    };
  }

  // ──────────────────────────────────────────────────────────
  // Suppression Management
  // ──────────────────────────────────────────────────────────

  /**
   * Add suppression rule
   */
  addSuppression(
    ruleId: string,
    duration?: number,
    reason?: string,
  ): SuppressionRule {
    const id = this.generateId();
    const suppressionDuration = duration ?? this.options.defaultDuration;

    const rule: SuppressionRule = {
      id,
      ruleId,
      startTime: Date.now(),
      duration: suppressionDuration,
      reason,
      enabled: true,
    };

    this.suppressions.set(id, rule);
    this.logger.info(
      `Suppression added: ruleId=${ruleId}, duration=${suppressionDuration}ms, reason=${reason ?? "none"}`,
    );

    this.enforceMaxSuppressions();
    return rule;
  }

  /**
   * Remove suppression by ID
   */
  removeSuppression(id: string): boolean {
    const rule = this.suppressions.get(id);
    if (!rule) {
      return false;
    }

    this.suppressions.delete(id);
    this.logger.info(`Suppression removed: id=${id}, ruleId=${rule.ruleId}`);
    return true;
  }

  /**
   * Enable suppression
   */
  enableSuppression(id: string): boolean {
    const rule = this.suppressions.get(id);
    if (!rule) {
      return false;
    }

    rule.enabled = true;
    this.logger.info(`Suppression enabled: id=${id}`);
    return true;
  }

  /**
   * Disable suppression
   */
  disableSuppression(id: string): boolean {
    const rule = this.suppressions.get(id);
    if (!rule) {
      return false;
    }

    rule.enabled = false;
    this.logger.info(`Suppression disabled: id=${id}`);
    return true;
  }

  /**
   * Get suppression by ID
   */
  getSuppression(id: string): SuppressionRule | undefined {
    return this.suppressions.get(id);
  }

  /**
   * Get all suppressions
   */
  getAllSuppressions(): SuppressionRule[] {
    return Array.from(this.suppressions.values());
  }

  /**
   * Get suppressions for a rule ID
   */
  getSuppressionsForRule(ruleId: string): SuppressionRule[] {
    return this.getAllSuppressions().filter(
      (s) => s.ruleId === ruleId && s.enabled && !this.isExpired(s),
    );
  }

  // ──────────────────────────────────────────────────────────
  // Suppression Check
  // ──────────────────────────────────────────────────────────

  /**
   * Check if an alert should be suppressed
   */
  checkSuppression(ruleId: string): SuppressionResult {
    const activeSuppressions = this.getSuppressionsForRule(ruleId);

    if (activeSuppressions.length === 0) {
      return { suppressed: false };
    }

    // Return the first active suppression
    const rule = activeSuppressions[0];
    const remainingMs = Math.max(0, rule.startTime + rule.duration - Date.now());

    return {
      suppressed: true,
      rule,
      remainingMs,
    };
  }

  /**
   * Check if alert is suppressed
   */
  isSuppressed(ruleId: string): boolean {
    return this.checkSuppression(ruleId).suppressed;
  }

  // ──────────────────────────────────────────────────────────
  // Cleanup
  // ──────────────────────────────────────────────────────────

  /**
   * Remove expired suppressions
   */
  cleanupExpired(): number {
    let removed = 0;

    for (const [id, rule] of this.suppressions) {
      if (this.isExpired(rule)) {
        this.suppressions.delete(id);
        removed++;
      }
    }

    if (removed > 0) {
      this.logger.info(`Cleaned up ${removed} expired suppressions`);
    }

    return removed;
  }

  /**
   * Clear all suppressions
   */
  clearAll(): void {
    this.suppressions.clear();
    this.logger.info("All suppressions cleared");
  }

  // ──────────────────────────────────────────────────────────
  // Stats
  // ──────────────────────────────────────────────────────────

  /**
   * Get suppression count
   */
  getSuppressionCount(): number {
    return this.suppressions.size;
  }

  /**
   * Get active suppression count
   */
  getActiveSuppressionCount(): number {
    return this.getAllSuppressions().filter(
      (s) => s.enabled && !this.isExpired(s),
    ).length;
  }

  /**
   * Get suppression stats
   */
  getStats(): {
    total: number;
    active: number;
    expired: number;
    disabled: number;
  } {
    const all = this.getAllSuppressions();
    const now = Date.now();

    return {
      total: all.length,
      active: all.filter((s) => s.enabled && !this.isExpired(s)).length,
      expired: all.filter((s) => this.isExpired(s)).length,
      disabled: all.filter((s) => !s.enabled).length,
    };
  }

  // ──────────────────────────────────────────────────────────
  // Internal Methods
  // ──────────────────────────────────────────────────────────

  private generateId(): string {
    return `sup_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  private isExpired(rule: SuppressionRule): boolean {
    return Date.now() > rule.startTime + rule.duration;
  }

  private enforceMaxSuppressions(): void {
    if (this.suppressions.size <= this.options.maxSuppressions) {
      return;
    }

    // Remove oldest expired suppressions first
    const sorted = this.getAllSuppressions().sort(
      (a, b) => a.startTime - b.startTime,
    );

    let toRemove = this.suppressions.size - this.options.maxSuppressions;

    for (const rule of sorted) {
      if (toRemove <= 0) break;
      if (this.isExpired(rule)) {
        this.suppressions.delete(rule.id);
        toRemove--;
      }
    }

    // If still over limit, remove oldest regardless of expiry
    if (toRemove > 0) {
      const remaining = this.getAllSuppressions().sort(
        (a, b) => a.startTime - b.startTime,
      );

      for (const rule of remaining) {
        if (toRemove <= 0) break;
        this.suppressions.delete(rule.id);
        toRemove--;
      }
    }
  }
}