import type { RefObject } from 'react';
type SelectionHost = {
    revealSelection(tag: number): Promise<void>;
    revealSelectionWithContext?(tag: number, related: number[]): Promise<void>;
};
export declare let createSelectionReveal: <Host extends {
    measure?(callback: () => void): void;
}>(read: () => SelectionHost | undefined, findNodeHandle: (node: Host) => number | null | undefined, requestFrame: (callback: () => void) => number, cancelFrame: (frame: number) => void) => (value?: string, related?: readonly RefObject<Host | null>[]) => RefObject<Host | null> | undefined;
export declare function bindSelectionReveal(host: {
    createSelectionReveal: typeof createSelectionReveal;
}): void;
export {};
//# sourceMappingURL=selection-reveal.d.ts.map