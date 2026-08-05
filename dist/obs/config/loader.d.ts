/**
 * Config Loader
 * v1.3.0 - YAML/JSON configuration loading
 */
import type { ObsConfig, ValidationResult, ValidationError } from "./types.js";
/**
 * Config validation error
 */
export declare class ConfigValidationError extends Error {
    errors: ValidationError[];
    constructor(errors: ValidationError[]);
}
/**
 * Config Loader
 * Supports YAML and JSON formats
 */
export declare class ConfigLoader {
    private logger;
    /**
     * Load config file
     */
    load(configPath: string): Promise<ObsConfig>;
    /**
     * Watch config file for changes
     */
    watch(configPath: string, onChange: (config: ObsConfig) => void, onError?: (error: Error) => void): Promise<void>;
    /**
     * Validate config file
     */
    validate(configPath: string): Promise<ValidationResult>;
    /**
     * Load from environment variables
     */
    loadFromEnv(): Partial<ObsConfig>;
    private resolvePath;
    private mergeWithDefaults;
    private validateConfig;
}
