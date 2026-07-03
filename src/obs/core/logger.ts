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

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

export function createLogger(module: string, minLevel: LogLevel = "info"): Logger {
  const minPriority = LOG_LEVELS[minLevel];

  function log(level: LogLevel, msg: string, ...args: unknown[]): void {
    if (LOG_LEVELS[level] < minPriority) return;
    const ts = new Date().toISOString();
    const prefix = `[${ts}] [${level.toUpperCase()}] [${module}]`;
    const fn = level === "error" ? console.error : console.log;
    fn(`${prefix} ${msg}`, ...args);
  }

  return {
    debug: (m, ...a) => log("debug", m, ...a),
    info: (m, ...a) => log("info", m, ...a),
    warn: (m, ...a) => log("warn", m, ...a),
    error: (m, ...a) => log("error", m, ...a),
  };
}
