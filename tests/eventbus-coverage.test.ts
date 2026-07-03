// claw-obs - EventBus Tests
// Additional tests to improve coverage

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { EventBus } from "../src/obs/core/event_bus.js";

describe("EventBus - Additional Coverage", () => {
  let eventBus: EventBus;

  beforeEach(() => {
    eventBus = new EventBus();
  });

  afterEach(() => {
    eventBus.removeAll();
  });

  describe("Basic Operations", () => {
    it("should add listeners with on()", () => {
      const handler = vi.fn();
      eventBus.on("test-event", handler);
      expect(eventBus.listenerCount("test-event")).toBe(1);
    });

    it("should remove listeners with off()", () => {
      const handler = vi.fn();
      eventBus.on("test-event", handler);
      eventBus.off("test-event", handler);
      expect(eventBus.listenerCount("test-event")).toBe(0);
    });

    it("should emit event with data", () => {
      const handler = vi.fn();
      eventBus.on("test-event", handler);
      
      eventBus.emit("test-event", { data: "test" });
      
      expect(handler).toHaveBeenCalledWith({ data: "test" });
    });

    it("should handle multiple listeners", () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      
      eventBus.on("test-event", handler1);
      eventBus.on("test-event", handler2);
      
      eventBus.emit("test-event", "payload");
      
      expect(handler1).toHaveBeenCalledWith("payload");
      expect(handler2).toHaveBeenCalledWith("payload");
    });

    it("should handle events without listeners", () => {
      expect(() => {
        eventBus.emit("no-listener", "payload");
      }).not.toThrow();
    });
  });

  describe("Listener Count", () => {
    it("should return 0 for non-existent event", () => {
      expect(eventBus.listenerCount("non-existent")).toBe(0);
    });

    it("should count multiple listeners", () => {
      eventBus.on("event", () => {});
      eventBus.on("event", () => {});
      eventBus.on("event", () => {});
      expect(eventBus.listenerCount("event")).toBe(3);
    });
  });

  describe("removeAll", () => {
    it("should remove all listeners", () => {
      eventBus.on("event-1", () => {});
      eventBus.on("event-2", () => {});
      
      eventBus.removeAll();
      
      expect(eventBus.listenerCount("event-1")).toBe(0);
      expect(eventBus.listenerCount("event-2")).toBe(0);
    });
  });

  describe("Error Handling", () => {
    it("should handle listener errors silently", () => {
      const errorHandler = vi.fn(() => {
        throw new Error("Listener error");
      });
      const normalHandler = vi.fn();
      
      eventBus.on("error-event", errorHandler);
      eventBus.on("error-event", normalHandler);
      
      // Should not throw
      expect(() => {
        eventBus.emit("error-event", "payload");
      }).not.toThrow();
      
      // Normal handler should still be called
      expect(normalHandler).toHaveBeenCalledWith("payload");
    });

    it("should handle different data types", () => {
      const handler = vi.fn();
      eventBus.on("mixed", handler);
      
      eventBus.emit("mixed", "string");
      eventBus.emit("mixed", 123);
      eventBus.emit("mixed", { object: true });
      eventBus.emit("mixed", [1, 2, 3]);
      eventBus.emit("mixed", null);
      eventBus.emit("mixed", undefined);
      
      expect(handler).toHaveBeenCalledTimes(6);
    });
  });

  describe("Event Patterns", () => {
    it("should handle events with special characters", () => {
      const handler = vi.fn();
      eventBus.on("event.with.dots", handler);
      eventBus.on("event-with-dashes", handler);
      eventBus.on("event_with_underscores", handler);
      
      eventBus.emit("event.with.dots", "payload");
      eventBus.emit("event-with-dashes", "payload");
      eventBus.emit("event_with_underscores", "payload");
      
      expect(handler).toHaveBeenCalledTimes(3);
    });

    it("should handle case-sensitive events", () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      
      eventBus.on("Event", handler1);
      eventBus.on("event", handler2);
      
      eventBus.emit("Event", "upper");
      eventBus.emit("event", "lower");
      
      expect(handler1).toHaveBeenCalledWith("upper");
      expect(handler2).toHaveBeenCalledWith("lower");
    });
  });

  describe("Remove Specific Listener", () => {
    it("should only remove specific handler", () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      
      eventBus.on("event", handler1);
      eventBus.on("event", handler2);
      
      eventBus.off("event", handler1);
      
      eventBus.emit("event", "payload");
      
      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).toHaveBeenCalledWith("payload");
    });

    it("should handle removing non-existent handler", () => {
      const handler = vi.fn();
      
      // Should not throw
      expect(() => {
        eventBus.off("non-existent", handler);
      }).not.toThrow();
    });
  });
});
