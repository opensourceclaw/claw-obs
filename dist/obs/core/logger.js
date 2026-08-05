"use strict";
/**
 * Simple logger for claw-obs
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLogger = createLogger;
const LOG_LEVELS = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};
function createLogger(module, minLevel = "info") {
    const minPriority = LOG_LEVELS[minLevel];
    function log(level, msg, ...args) {
        if (LOG_LEVELS[level] < minPriority)
            return;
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
