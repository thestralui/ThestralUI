import type { SafeAreaInsets } from '@thestralui/contracts/environment/insets';
type Edge = keyof SafeAreaInsets;
type InsetsSource = {
    readonly didSetup: boolean;
    getInsets(): SafeAreaInsets;
    subscribe(listener: () => void): () => void;
};
export declare function createInsetsReader(read: () => InsetsSource): {
    inset: (edge: Edge) => number;
    resolveSafeAreaVariable: (name: string) => number | undefined;
    subscribeToSafeArea: (listener: () => void) => () => void;
};
export declare function expandInsets(read: (edge: Edge) => number, rtl: boolean, key: string, direction?: unknown, insets?: SafeAreaInsets | null): [string, number][] | undefined;
export {};
//# sourceMappingURL=insets.d.ts.map