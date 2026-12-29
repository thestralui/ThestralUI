import type { Middleware, UseFloatingOptions } from './useRepositionOnNative.js';
import type { Rect, Side } from './contracts/positioning.js';
export declare function overlayMiddleware<Root>(middleware: UseFloatingOptions['middleware'], nativeOverlayRoot: {
    current?: Root | null;
} | null | undefined, opening: symbol, insets: Record<Side, number>, keyboardTop: () => number, measureOverlay: (root: Root) => Promise<Rect>, relativePosition: (element: unknown, x: number, y: number) => Partial<Pick<Rect, 'x' | 'y'>> | Promise<Partial<Pick<Rect, 'x' | 'y'>>>): Middleware[];
//# sourceMappingURL=overlayMiddleware.native.d.ts.map