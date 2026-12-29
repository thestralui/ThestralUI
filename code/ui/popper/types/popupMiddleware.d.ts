import { flip, shift, type ArrowOptions, type Middleware, type MiddlewareState, type OffsetOptions, type SizeOptions } from './useRepositionOnNative.js';
import type { PositionOptions } from './contracts/positioning.js';
interface PopupOptions {
    isWeb: boolean;
    offsetOptions: OffsetOptions;
    allowFlip: boolean | Parameters<typeof flip>[0];
    stayInFrame: boolean | Parameters<typeof shift>[0];
    arrowEl: ArrowOptions['element'] | null;
    arrowSize: NonNullable<PositionOptions['arrowSize']>;
    resize?: boolean | Omit<SizeOptions, 'apply'> | ((state: MiddlewareState) => Omit<SizeOptions, 'apply'>);
    applyResize: NonNullable<SizeOptions['apply']>;
    applySize: NonNullable<SizeOptions['apply']>;
}
export declare function popupMiddleware({ isWeb, offsetOptions, allowFlip, stayInFrame, arrowEl, arrowSize, resize, applyResize, applySize, }: PopupOptions): Middleware[];
export {};
//# sourceMappingURL=popupMiddleware.d.ts.map