/** claw-obs v1.0.0 — Event Bus */
type Listener = (event: unknown) => void;
export declare class EventBus {
    private listeners;
    on(event: string, listener: Listener): void;
    off(event: string, listener: Listener): void;
    emit(event: string, data: unknown): void;
    removeAll(): void;
    listenerCount(event: string): number;
}
export {};
