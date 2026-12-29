import type { WindowSize as DisplayMetrics } from './contracts/viewport.js';
type DimensionsValue = {
    window: DisplayMetrics;
    screen: DisplayMetrics;
};
type Listener = (value: DimensionsValue) => void;
export declare function dimensions(visual: boolean): {
    get(dimension: keyof DimensionsValue, owner?: Window | undefined): DisplayMetrics;
    set(initialDimensions: DimensionsValue | null): void;
    addEventListener(type: 'change', handler: Listener, owner?: Window | undefined): {
        remove: () => void;
    };
    removeEventListener: (_type: 'change', handler: Listener, owner?: Window | undefined) => void;
};
export {};
//# sourceMappingURL=dimensionsApi.d.ts.map