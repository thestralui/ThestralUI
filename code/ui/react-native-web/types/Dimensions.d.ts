export type DisplayMetrics = {
    fontScale: number;
    height: number;
    scale: number;
    width: number;
};
type DimensionsValue = {
    window: DisplayMetrics;
    screen: DisplayMetrics;
};
type DimensionKey = 'window' | 'screen';
type DimensionEventListenerType = 'change';
type Listener = (value: DimensionsValue) => void;
export declare const Dimensions: {
    get(dimension: DimensionKey, owner?: Window | undefined): DisplayMetrics;
    set(initialDimensions: DimensionsValue | null): void;
    addEventListener(type: DimensionEventListenerType, handler: Listener, owner?: Window | undefined): {
        remove: () => void;
    };
    removeEventListener(_type: DimensionEventListenerType, handler: Listener, owner?: Window | undefined): void;
};
export {};
//# sourceMappingURL=Dimensions.d.ts.map