/**
 * Simple logger for claw-obs
 */
export type LogLevel = "debug" | "info" | "warn" | "error";
export interface Logger {
    debug(msg: string, ...args: unknown[]): void;
    info(msg: string, ...args: unknown[]): void;
    warn(msg: string, ...args: unknown[]): void;
    error(msg: string, ...args: unknown[]): void;
}
export declare function createLogger(module: string, minLevel?: LogLevel): Logger;
