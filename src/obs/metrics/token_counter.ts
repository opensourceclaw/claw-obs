/** claw-obs v1.0.0 — Token Counter */
export class TokenCounter {
  private promptTokens = 0;
  private completionTokens = 0;
  private totalCalls = 0;

  record(promptTokens: number, completionTokens: number): void {
    this.promptTokens += promptTokens;
    this.completionTokens += completionTokens;
    this.totalCalls++;
  }

  get totals(): { prompt: number; completion: number; total: number; calls: number } {
    return {
      prompt: this.promptTokens,
      completion: this.completionTokens,
      total: this.promptTokens + this.completionTokens,
      calls: this.totalCalls,
    };
  }

  get averagePerCall(): number {
    return this.totalCalls > 0
      ? (this.promptTokens + this.completionTokens) / this.totalCalls
      : 0;
  }

  reset(): void {
    this.promptTokens = 0;
    this.completionTokens = 0;
    this.totalCalls = 0;
  }
}

/** claw-obs v1.0.0 — Cost Tracker */
export class CostTracker {
  private totalCost = 0;
  private modelCosts = new Map<string, number>();

  private static PRICING: Record<string, { prompt: number; completion: number }> = {
    "gpt-4": { prompt: 0.03, completion: 0.06 },
    "gpt-4o": { prompt: 0.005, completion: 0.015 },
    "claude-3.5-sonnet": { prompt: 0.003, completion: 0.015 },
    default: { prompt: 0.001, completion: 0.002 },
  };

  record(model: string, promptTokens: number, completionTokens: number): void {
    const pricing = CostTracker.PRICING[model] ?? CostTracker.PRICING["default"];
    const cost =
      (promptTokens / 1000) * pricing.prompt +
      (completionTokens / 1000) * pricing.completion;
    this.totalCost += cost;
    this.modelCosts.set(model, (this.modelCosts.get(model) ?? 0) + cost);
  }

  get totals(): { total: number; byModel: Record<string, number> } {
    const byModel: Record<string, number> = {};
    for (const [k, v] of this.modelCosts) byModel[k] = Math.round(v * 10000) / 10000;
    return { total: Math.round(this.totalCost * 10000) / 10000, byModel };
  }

  reset(): void {
    this.totalCost = 0;
    this.modelCosts.clear();
  }
}
