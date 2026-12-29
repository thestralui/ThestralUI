import type { ComponentRef } from 'react';
type Layer = ComponentRef<'span'>;
type Owner = Layer['ownerDocument'];
type Listener = () => void;
export declare let layerHost: (value: unknown) => Layer | null;
export declare let layerOwner: (node: Layer | null) => Owner | undefined;
export declare let activeLayers: () => Layer[];
export declare let getDismissableLayerCount: () => number;
export declare let subscribeToLayerChanges: (listener: Listener) => () => void;
export declare let observeLayers: (doc: Owner, update: Listener) => () => void;
export declare let layersAbove: (node: Layer | null) => number;
export declare let registerLayer: (node: Layer, order: number) => () => void;
export declare let registerBranch: (node: Layer, branches?: Set<Layer>) => () => void;
export declare let isBranch: (target: Layer, branches?: ReadonlySet<Layer>) => boolean;
export declare let isTopLayer: (node: Layer) => boolean;
export declare let pointerLayer: (node: Layer | null) => {
    highest: Layer;
    enabled: boolean;
} | undefined;
export declare let makeInert: (node: Layer, highest: Layer) => (() => void) | undefined;
export declare let disableOutside: (node: Layer) => () => void;
export declare let observePointerLayer: (doc: Owner, update: Listener) => () => void;
export declare let consumeEscapeRelease: (node: Layer | null) => void;
export declare let observePointerOutside: (doc: Owner, inside: {
    current: boolean;
}, current: () => boolean, outside: (event: React.PointerEvent['nativeEvent']) => void) => (() => void) | undefined;
export declare let observeFocusOutside: (node: Layer, inside: {
    current: boolean;
}, outside: (event: React.FocusEvent['nativeEvent']) => void) => () => void;
export declare let dispatchDiscrete: <E extends CustomEvent>(flush: (dispatch: () => void) => void, target: E['target'], event: E) => void;
export declare function bindRuntimeOverlayLayers(host: {
    layerHost: typeof layerHost;
    layerOwner: typeof layerOwner;
    activeLayers: typeof activeLayers;
    getDismissableLayerCount: typeof getDismissableLayerCount;
    subscribeToLayerChanges: typeof subscribeToLayerChanges;
    observeLayers: typeof observeLayers;
    layersAbove: typeof layersAbove;
    registerLayer: typeof registerLayer;
    registerBranch: typeof registerBranch;
    isBranch: typeof isBranch;
    isTopLayer: typeof isTopLayer;
    pointerLayer: typeof pointerLayer;
    makeInert: typeof makeInert;
    disableOutside: typeof disableOutside;
    observePointerLayer: typeof observePointerLayer;
    consumeEscapeRelease: typeof consumeEscapeRelease;
    observePointerOutside: typeof observePointerOutside;
    observeFocusOutside: typeof observeFocusOutside;
    dispatchDiscrete: typeof dispatchDiscrete;
}): void;
export {};
//# sourceMappingURL=layers.d.ts.map