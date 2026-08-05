"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CostTracker = exports.TokenCounter = void 0;
/** claw-obs v1.0.0 — Token Counter */
class TokenCounter {
    promptTokens = 0;
    completionTokens = 0;
    totalCalls = 0;
    record(promptTokens, completionTokens) {
        this.promptTokens += promptTokens;
        this.completionTokens += completionTokens;
        this.totalCalls++;
    }
    get totals() {
        return {
            prompt: this.promptTokens,
            completion: this.completionTokens,
            total: this.promptTokens + this.completionTokens,
            calls: this.totalCalls,
        };
    }
    get averagePerCall() {
        return this.totalCalls > 0
            ? (this.promptTokens + this.completionTokens) / this.totalCalls
            : 0;
    }
    reset() {
        this.promptTokens = 0;
        this.completionTokens = 0;
        this.totalCalls = 0;
    }
}
exports.TokenCounter = TokenCounter;
/** claw-obs v1.0.0 — Cost Tracker */
class CostTracker {
    totalCost = 0;
    modelCosts = new Map();
    static PRICING = {
        "gpt-4": { prompt: 0.03, completion: 0.06 },
        "gpt-4o": { prompt: 0.005, completion: 0.015 },
        "claude-3.5-sonnet": { prompt: 0.003, completion: 0.015 },
        default: { prompt: 0.001, completion: 0.002 },
    };
    record(model, promptTokens, completionTokens) {
        const pricing = CostTracker.PRICING[model] ?? CostTracker.PRICING["default"];
        const cost = (promptTokens / 1000) * pricing.prompt +
            (completionTokens / 1000) * pricing.completion;
        this.totalCost += cost;
        this.modelCosts.set(model, (this.modelCosts.get(model) ?? 0) + cost);
    }
    get totals() {
        const byModel = {};
        for (const [k, v] of this.modelCosts)
            byModel[k] = Math.round(v * 10000) / 10000;
        return { total: Math.round(this.totalCost * 10000) / 10000, byModel };
    }
    reset() {
        this.totalCost = 0;
        this.modelCosts.clear();
    }
}
exports.CostTracker = CostTracker;
