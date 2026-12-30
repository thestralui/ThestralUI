import type { RefObject } from 'react';
import type { createBrowserLayout } from './layout.js';
import type { LayoutEvent } from './dom/types.js';
import type { MeasureCb, MeasureInWindowCb, WindowLayout } from '@thestralui/contracts/rendering/layout';
export type { MeasureCb, MeasureInWindowCb };
type NodeHost = Parameters<ReturnType<typeof createBrowserLayout>['registerLayoutNode']>[0];
type Dimensions = ReturnType<typeof import('./layout.js').measureBrowserNode>;
export declare let measure: (node: NodeHost, callback: MeasureCb) => Dimensions;
export declare let measureInWindow: (node: NodeHost, callback: MeasureInWindowCb) => Promise<WindowLayout | null>;
export declare let createMeasure: (node: NodeHost) => (callback: MeasureCb) => Dimensions;
export declare let createMeasureInWindow: (node: NodeHost) => (callback: MeasureInWindowCb) => Promise<WindowLayout | null>;
export declare let createMeasureLayout: (node: NodeHost) => (relativeTo: NodeHost, callback: MeasureCb) => Dimensions;
export declare let enable: () => void;
export declare let useElementLayout: (ref: RefObject<{
    host?: unknown;
}>, onLayout?: ((event: LayoutEvent) => void) | null) => void;
export declare function bindWebRenderingLayoutBinding(host: {
    measure: typeof measure;
    measureInWindow: typeof measureInWindow;
    createMeasure: typeof createMeasure;
    createMeasureInWindow: typeof createMeasureInWindow;
    createMeasureLayout: typeof createMeasureLayout;
    enable: typeof enable;
    useElementLayout: typeof useElementLayout;
}): void;
//# sourceMappingURL=layout-binding.d.ts.map