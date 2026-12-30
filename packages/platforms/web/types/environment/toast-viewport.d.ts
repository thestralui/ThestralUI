type Viewport = NonNullable<ParentNode['parentElement']>;
export declare function observeToastHeight(setViewportHeight: (height: number) => void): (() => void) | undefined;
export declare function observeToastShortcut(viewport: Viewport, hotkey: readonly string[], expand: () => void): () => void;
export declare function revealToastBottom(host: unknown): void;
export declare function toastHeight(host: unknown): number | undefined;
export declare function toastContains(viewport: Viewport, target: unknown): boolean;
export declare function toastFocused(viewport: Viewport): boolean;
export declare function focusAdjacentToast(current: Viewport): void;
export {};
//# sourceMappingURL=toast-viewport.d.ts.map