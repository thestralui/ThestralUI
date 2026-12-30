export type { WindowSize as DisplayMetrics } from '@thestralui/contracts/environment/viewport';
export declare const Dimensions: {
    get(dimension: keyof {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    }, owner?: Window | undefined): import("@thestralui/contracts/environment/viewport").WindowSize;
    set(initialDimensions: {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    } | null): void;
    addEventListener(type: 'change', handler: (value: {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    }) => void, owner?: Window | undefined): {
        remove: () => void;
    };
    removeEventListener: (_type: 'change', handler: (value: {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    }) => void, owner?: Window | undefined) => void;
};
//# sourceMappingURL=visual-dimensions.d.ts.map