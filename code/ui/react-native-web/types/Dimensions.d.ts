export type { WindowSize as DisplayMetrics } from './contracts/viewport.js';
export declare const Dimensions: {
    get(dimension: keyof {
        window: import("./Dimensions.js").DisplayMetrics;
        screen: import("./Dimensions.js").DisplayMetrics;
    }, owner?: Window | undefined): import("./Dimensions.js").DisplayMetrics;
    set(initialDimensions: {
        window: import("./Dimensions.js").DisplayMetrics;
        screen: import("./Dimensions.js").DisplayMetrics;
    } | null): void;
    addEventListener(type: 'change', handler: (value: {
        window: import("./Dimensions.js").DisplayMetrics;
        screen: import("./Dimensions.js").DisplayMetrics;
    }) => void, owner?: Window | undefined): {
        remove: () => void;
    };
    removeEventListener: (_type: 'change', handler: (value: {
        window: import("./Dimensions.js").DisplayMetrics;
        screen: import("./Dimensions.js").DisplayMetrics;
    }) => void, owner?: Window | undefined) => void;
};
//# sourceMappingURL=Dimensions.d.ts.map