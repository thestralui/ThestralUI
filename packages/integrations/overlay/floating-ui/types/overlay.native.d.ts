import type { Middleware, UseFloatingOptions } from './Floating.js';
import type { Rect, Side } from '@thestralui/contracts/overlay/positioning';
export declare function overlayMiddleware<Root>(middleware: UseFloatingOptions['middleware'], nativeOverlayRoot: {
    current?: Root | null;
} | null | undefined, opening: symbol, insets: Record<Side, number>, keyboardTop: () => number, measureOverlay: (root: Root) => Promise<Rect>, relativePosition: (element: unknown, x: number, y: number) => Partial<Pick<Rect, 'x' | 'y'>> | Promise<Partial<Pick<Rect, 'x' | 'y'>>>, windowOffset: (element: object) => number): Middleware[];
//# sourceMappingURL=overlay.native.d.ts.map