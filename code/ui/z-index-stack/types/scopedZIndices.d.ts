type Layer = {
    ranks: Map<symbol, number>;
    highest: number | undefined;
};
type Registry = Record<number, Layer>;
export declare const ZIndicesByContext: Registry;
export declare const ZIndexRegistryContext: import("react").Context<Registry>;
export declare function registerScopedZIndex(registry: Registry, depth: number, onAllocate: (slot: number) => void): {
    slot: number;
    update(value: number): void;
    remove(): void;
};
export {};
//# sourceMappingURL=scopedZIndices.d.ts.map