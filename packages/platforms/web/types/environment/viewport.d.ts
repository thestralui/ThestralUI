import type { WindowSize } from '@thestralui/contracts/environment/viewport';
type Target = {
    addEventListener(type: 'resize', listener: () => void): void;
    removeEventListener(type: 'resize', listener: () => void): void;
};
type Host = Target & {
    document: {
        documentElement: {
            clientHeight: number;
            clientWidth: number;
        };
    };
    devicePixelRatio: number;
    visualViewport?: (Target & {
        width: number;
        height: number;
    }) | null;
    screen: {
        height: number;
        width: number;
    };
    [active]?: ViewportStore;
};
type Snapshot = {
    window: WindowSize;
    screen: WindowSize;
};
type ViewportStore = {
    sheet: {
        peak: number;
        visible: number;
        mounted: number;
    };
    host: Host;
    layout?: Snapshot;
    visible?: Snapshot;
    subscribe(notify: () => void, includeVisual?: boolean): () => void;
};
declare const active: unique symbol;
export declare function viewport(host: Host): ViewportStore;
export declare function measureViewport(store: ViewportStore, fontScale?: number): Snapshot;
export {};
//# sourceMappingURL=viewport.d.ts.map