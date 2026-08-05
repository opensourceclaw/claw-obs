"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventBus = void 0;
class EventBus {
    listeners = new Map();
    on(event, listener) {
        if (!this.listeners.has(event))
            this.listeners.set(event, new Set());
        this.listeners.get(event).add(listener);
    }
    off(event, listener) {
        this.listeners.get(event)?.delete(listener);
    }
    emit(event, data) {
        this.listeners.get(event)?.forEach((fn) => {
            try {
                fn(data);
            }
            catch { /* silent */ }
        });
    }
    removeAll() {
        this.listeners.clear();
    }
    listenerCount(event) {
        return this.listeners.get(event)?.size ?? 0;
    }
}
exports.EventBus = EventBus;
