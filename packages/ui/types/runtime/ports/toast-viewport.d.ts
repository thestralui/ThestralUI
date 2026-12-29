import type { ComponentRef } from 'react';
type Viewport = ComponentRef<'span'>;
export declare let observeToastHeight: (setViewportHeight: (height: number) => void) => (() => void) | undefined;
export declare let observeToastShortcut: (viewport: Viewport, hotkey: readonly string[], expand: () => void) => () => void;
export declare let revealToastBottom: (host: unknown) => void;
export declare let toastHeight: (host: unknown) => number | undefined;
export declare let toastContains: (viewport: Viewport, target: unknown) => boolean;
export declare let toastFocused: (viewport: Viewport) => boolean;
export declare let focusAdjacentToast: (current: Viewport) => void;
export declare function bindToastViewport(host: {
    observeToastHeight: typeof observeToastHeight;
    observeToastShortcut: typeof observeToastShortcut;
    revealToastBottom: typeof revealToastBottom;
    toastHeight: typeof toastHeight;
    toastContains: typeof toastContains;
    toastFocused: typeof toastFocused;
    focusAdjacentToast: typeof focusAdjacentToast;
}): void;
export {};
//# sourceMappingURL=toast-viewport.d.ts.map