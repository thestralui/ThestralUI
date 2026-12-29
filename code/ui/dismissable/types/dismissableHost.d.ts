type Layer = NonNullable<ParentNode['parentElement']>;
type Owner = Layer['ownerDocument'];
type Listener = () => void;
export declare function layerHost(value: unknown): Layer | null;
export declare function layerOwner(node: Layer | null): Owner | undefined;
export declare function getDismissableLayerCount(): number;
export declare function activeLayers(): Layer[];
export declare function subscribeToLayerChanges(listener: Listener): () => void;
export declare function observeLayers(doc: Owner, update: Listener): () => void;
export declare function layersAbove(node: Layer | null): number;
export declare function registerLayer(node: Layer, order: number): () => void;
export declare function registerBranch(node: Layer, branches?: Set<Layer>): () => void;
export declare function isBranch(target: Layer, branches?: ReadonlySet<Layer>): boolean;
export declare function isTopLayer(node: Layer): boolean;
export declare function pointerLayer(node: Layer | null): {
    highest: Layer;
    enabled: boolean;
} | undefined;
export declare function makeInert(node: Layer, highest: Layer): (() => void) | undefined;
export declare function disableOutside(node: Layer): () => void;
export declare function observePointerLayer(doc: Owner, update: Listener): () => void;
export declare function consumeEscapeRelease(node: Layer | null): void;
export declare function observePointerOutside(doc: Owner, inside: {
    current: boolean;
}, isCurrent: () => boolean, outside: (event: PointerEvent) => void): (() => void) | undefined;
export declare function observeFocusOutside(node: Layer, inside: {
    current: boolean;
}, outside: (event: FocusEvent) => void): () => void;
export declare function dispatchDiscrete<E extends CustomEvent>(flush: (dispatch: () => void) => void, target: E['target'], event: E): void;
export {};
//# sourceMappingURL=dismissableHost.d.ts.map