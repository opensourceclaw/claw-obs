/** claw-obs v1.0.0 — Token Counter */
export declare class TokenCounter {
    private promptTokens;
    private completionTokens;
    private totalCalls;
    record(promptTokens: number, completionTokens: number): void;
    get totals(): {
        prompt: number;
        completion: number;
        total: number;
        calls: number;
    };
    get averagePerCall(): number;
    reset(): void;
}
/** claw-obs v1.0.0 — Cost Tracker */
export declare class CostTracker {
    private totalCost;
    private modelCosts;
    private static PRICING;
    record(model: string, promptTokens: number, completionTokens: number): void;
    get totals(): {
        total: number;
        byModel: Record<string, number>;
    };
    reset(): void;
}
