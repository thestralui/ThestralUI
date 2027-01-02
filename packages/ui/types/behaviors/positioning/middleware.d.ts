import type { RefObject } from 'react';
import type { Rect, Side } from '@thestralui/contracts/overlay/positioning';
import type { ArrowOptions, OffsetOptions, Middleware, SizeOptions, UseFloatingOptions, flip, shift } from './floating.js';
export declare let popupMiddleware: (options: {
    isWeb: boolean;
    offsetOptions: OffsetOptions;
    allowFlip: boolean | Parameters<typeof flip>[0];
    stayInFrame: boolean | Parameters<typeof shift>[0];
    arrowEl: ArrowOptions['element'] | null;
    arrowSize: number;
    resize?: boolean | Omit<SizeOptions, 'apply'>;
    applyResize: NonNullable<SizeOptions['apply']>;
    applySize: NonNullable<SizeOptions['apply']>;
}) => Middleware[];
export declare let overlayMiddleware: <Root>(middleware: UseFloatingOptions['middleware'], nativeOverlayRoot: RefObject<Root | null> | undefined, opening: symbol, insets: Record<Side, number>, keyboardTop: () => number, measureOverlay: (root: Root) => Promise<Rect>, relativePosition: (element: unknown, x: number, y: number) => Partial<Pick<Rect, 'x' | 'y'>> | Promise<Partial<Pick<Rect, 'x' | 'y'>>>, windowOffset: (element: object) => number) => Middleware[];
export declare function bindBehaviorsPositioningMiddlewareCommon(host: {
    popupMiddleware: typeof popupMiddleware;
}): void;
export declare function bindBehaviorsPositioningMiddlewareNative(host: {
    overlayMiddleware: typeof overlayMiddleware;
}): void;
//# sourceMappingURL=middleware.d.ts.map