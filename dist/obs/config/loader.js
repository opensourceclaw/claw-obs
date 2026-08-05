"use strict";
/**
 * Config Loader
 * v1.3.0 - YAML/JSON configuration loading
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigLoader = exports.ConfigValidationError = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const yaml = __importStar(require("js-yaml"));
const logger_js_1 = require("../core/logger.js");
/**
 * Default configuration
 */
const DEFAULT_CONFIG = {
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
class ConfigValidationError extends Error {
    errors;
    constructor(errors) {
        super(`Config validation failed: ${errors.map((e) => e.message).join(", ")}`);
        this.errors = errors;
        this.name = "ConfigValidationError";
    }
}
exports.ConfigValidationError = ConfigValidationError;
/**
 * Config Loader
 * Supports YAML and JSON formats
 */
class ConfigLoader {
    logger = (0, logger_js_1.createLogger)("config-loader");
    /**
     * Load config file
     */
    async load(configPath) {
        const resolvedPath = this.resolvePath(configPath);
        const content = await fs.readFile(resolvedPath, "utf-8");
        let rawConfig;
        if (resolvedPath.endsWith(".yaml") || resolvedPath.endsWith(".yml")) {
            rawConfig = yaml.load(content);
        }
        else if (resolvedPath.endsWith(".json")) {
            rawConfig = JSON.parse(content);
        }
        else {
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
    async watch(configPath, onChange, onError) {
        const resolvedPath = this.resolvePath(configPath);
        try {
            const watcher = fs.watch(resolvedPath);
            for await (const event of watcher) {
                if (event.eventType === "change") {
                    try {
                        const config = await this.load(configPath);
                        onChange(config);
                        this.logger.info(`Config reloaded: ${resolvedPath}`);
                    }
                    catch (e) {
                        this.logger.error("Config reload failed:", e);
                        if (onError)
                            onError(e);
                    }
                }
            }
        }
        catch (e) {
            this.logger.error("Config watch failed:", e);
        }
        this.logger.info(`Watching config: ${resolvedPath}`);
    }
    /**
     * Validate config file
     */
    async validate(configPath) {
        try {
            const config = await this.load(configPath);
            return this.validateConfig(config);
        }
        catch (e) {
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
    loadFromEnv() {
        const config = {};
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
    resolvePath(configPath) {
        if (configPath.startsWith("~")) {
            return path.join(process.env.HOME ?? "", configPath.slice(1));
        }
        return path.resolve(configPath);
    }
    mergeWithDefaults(raw) {
        return {
            version: raw.version ?? DEFAULT_CONFIG.version,
            alerting: {
                ...DEFAULT_CONFIG.alerting,
                ...(raw.alerting ?? {}),
            },
            exporters: {
                ...DEFAULT_CONFIG.exporters,
                ...(raw.exporters ?? {}),
            },
            retention: {
                ...DEFAULT_CONFIG.retention,
                ...(raw.retention ?? {}),
            },
        };
    }
    validateConfig(config) {
        const errors = [];
        const warnings = [];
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
exports.ConfigLoader = ConfigLoader;
