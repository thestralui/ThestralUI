type Order = {
    original: number;
    active?: number;
};
export declare function useLayerOrder(): Order;
export declare function getLayerPath(orders: Order[]): number[];
type Branch = {
    depth: number;
    path: Order[];
};
export declare const ZIndexBranchContext: import("react").Context<Branch | null>;
type Entry = {
    path: number[];
    slot: number;
    offset: number;
    fixed?: number;
    highest: number;
    allocate: (slot: number) => void;
};
type Registry = Record<string, Entry[]>;
export declare const ZIndicesByContext: Registry;
export declare const ZIndexRegistryContext: import("react").Context<Registry>;
export declare function registerScopedZIndex(registry: Registry, key: number | string, base: number, path: number[], allocate: (slot: number) => void): {
    update(offset: number, fixed?: number): void;
    remove(): void;
};
export {};
//# sourceMappingURL=scopedZIndices.d.ts.map