import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets';
/** Browsers expose a visual viewport, but don't report a native keyboard frame. */
export declare function useKeyboardFrame(): KeyboardMetrics | undefined;
declare function observeViewportHeight(report: (occluded: number) => void): void | (() => void);
export declare const keyboardVisibility: {
    observeViewportHeight: typeof observeViewportHeight;
    useKeyboardVisible?: never;
};
export {};
//# sourceMappingURL=keyboard-visible.d.ts.map