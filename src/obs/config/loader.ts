/**
 * Config Loader
 * v1.3.0 - YAML/JSON configuration loading
 */

import * as fs from "fs/promises";
import * as path from "path";
import * as yaml from "js-yaml";
import { createLogger } from "../core/logger.js";
import type { ObsConfig, ValidationResult, ValidationError } from "./types.js";

/**
 * Default configuration
 */
const DEFAULT_CONFIG: ObsConfig = {
  version: "1.0",
  alerting: {
    history: {
      storageType: "memory",
      retentionDays: 30,
    },
    rules: [],
    suppressions: [],
    defaultCooldown: 300000,
  },
  exporters: {
    prometheus: {
      enabled: true,
      port: 9090,
      path: "/metrics",
    },
    json: {
      enabled: true,
      prettyPrint: false,
    },
  },
  retention: {
    metricRetentionDays: 7,
    alertRetentionDays: 30,
    cleanupIntervalMs: 3600000,
  },
};

/**
 * Config validation error
 */
export class ConfigValidationError extends Error {
  constructor(public errors: ValidationError[]) {
    super(`Config validation failed: ${errors.map((e) => e.message).join(", ")}`);
    this.name = "ConfigValidationError";
  }
}

/**
 * Config Loader
 * Supports YAML and JSON formats
 */
export class ConfigLoader {
  private logger = createLogger("config-loader");

  /**
   * Load config file
   */
  async load(configPath: string): Promise<ObsConfig> {
    const resolvedPath = this.resolvePath(configPath);
    const content = await fs.readFile(resolvedPath, "utf-8");

    let rawConfig: Record<string, unknown>;

    if (resolvedPath.endsWith(".yaml") || resolvedPath.endsWith(".yml")) {
      rawConfig = yaml.load(content) as Record<string, unknown>;
    } else if (resolvedPath.endsWith(".json")) {
      rawConfig = JSON.parse(content);
    } else {
      throw new Error(`Unsupported config file format: ${resolvedPath}`);
    }

    const config = this.mergeWithDefaults(rawConfig);

    const validation = this.validateConfig(config);
    if (!validation.valid) {
      this.logger.warn("Config validation failed:", validation.errors);
      throw new ConfigValidationError(validation.errors);
    }

    this.logger.info(`Config loaded from ${resolvedPath}`);
    return config;
  }

  /**
   * Watch config file for changes
   */
  async watch(
    configPath: string,
    onChange: (config: ObsConfig) => void,
    onError?: (error: Error) => void,
  ): Promise<void> {
    const resolvedPath = this.resolvePath(configPath);

    try {
      const watcher = fs.watch(resolvedPath);
      for await (const event of watcher) {
        if (event.eventType === "change") {
          try {
            const config = await this.load(configPath);
            onChange(config);
            this.logger.info(`Config reloaded: ${resolvedPath}`);
          } catch (e) {
            this.logger.error("Config reload failed:", e);
            if (onError) onError(e as Error);
          }
        }
      }
    } catch (e) {
      this.logger.error("Config watch failed:", e);
    }

    this.logger.info(`Watching config: ${resolvedPath}`);
  }

  /**
   * Validate config file
   */
  async validate(configPath: string): Promise<ValidationResult> {
    try {
      const config = await this.load(configPath);
      return this.validateConfig(config);
    } catch (e) {
      return {
        valid: false,
        errors: [
          {
            path: "",
            message: e instanceof Error ? e.message : String(e),
          },
        ],
      };
    }
  }

  /**
   * Load from environment variables
   */
  loadFromEnv(): Partial<ObsConfig> {
    const config: Partial<ObsConfig> = {};

    const promPort = process.env.CLAW_OBS_PROMETHEUS_PORT;
    if (promPort) {
      config.exporters = {
        prometheus: {
          enabled: true,
          port: parseInt(promPort, 10),
          path: process.env.CLAW_OBS_PROMETHEUS_PATH ?? "/metrics",
        },
      };
    }

    const historyFile = process.env.CLAW_OBS_HISTORY_FILE;
    if (historyFile) {
      config.alerting = {
        history: {
          storageType: "file",
          filePath: historyFile,
          retentionDays: 30,
        },
        rules: [],
        suppressions: [],
        defaultCooldown: 300000,
      };
    }

    return config;
  }

  // ──────────────────────────────────────────────────────────
  // Internal Methods
  // ──────────────────────────────────────────────────────────

  private resolvePath(configPath: string): string {
    if (configPath.startsWith("~")) {
      return path.join(process.env.HOME ?? "", configPath.slice(1));
    }
    return path.resolve(configPath);
  }

  private mergeWithDefaults(raw: Record<string, unknown>): ObsConfig {
    return {
      version: (raw.version as string) ?? DEFAULT_CONFIG.version,
      alerting: {
        ...DEFAULT_CONFIG.alerting,
        ...(raw.alerting as Record<string, unknown> ?? {}),
      },
      exporters: {
        ...DEFAULT_CONFIG.exporters,
        ...(raw.exporters as Record<string, unknown> ?? {}),
      },
      retention: {
        ...DEFAULT_CONFIG.retention,
        ...(raw.retention as Record<string, unknown> ?? {}),
      },
    } as ObsConfig;
  }

  private validateConfig(config: ObsConfig): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    if (config.version !== "1.0") {
      warnings.push({
        path: "version",
        message: `Unknown config version: ${config.version}`,
      });
    }

    if (config.alerting?.rules) {
      for (let i = 0; i < config.alerting.rules.length; i++) {
        const rule = config.alerting.rules[i];
        if (!rule.id) {
          errors.push({
            path: `alerting.rules[${i}].id`,
            message: "Rule id is required",
          });
        }
        if (!rule.name) {
          errors.push({
            path: `alerting.rules[${i}].name`,
            message: "Rule name is required",
          });
        }
      }
    }

    if (config.exporters?.prometheus?.enabled) {
      const port = config.exporters.prometheus.port;
      if (port < 1 || port > 65535) {
        errors.push({
          path: "exporters.prometheus.port",
          message: "Port must be between 1 and 65535",
          value: port,
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}