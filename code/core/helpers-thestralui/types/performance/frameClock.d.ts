export interface Frames {
    requestFrame(callback: (timestamp: number) => void): number;
    cancelFrame(handle: number): void;
    isVisible(): boolean;
    subscribeVisibility(listener: (visible: boolean) => void): () => void;
}
//# sourceMappingURL=frameClock.d.ts.map