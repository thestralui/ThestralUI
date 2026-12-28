import type { SizeRecipe } from './styleSchema.js';
/** a rung resolved: token keys stay keys, geometry is px */
export type ResolvedSizing = {
    /** the rung that rendered (degrades to the default in production) */
    name: string;
    fontSize: string;
    lineHeight: string;
    paddingInline: string;
    paddingBlock: string;
    gap: string;
    radius: string;
    /** text line box plus vertical padding, before any border */
    height: number;
    /** icon px for the rung */
    icon: number;
    /** the square controls: checkbox box, radio circle, switch track height */
    square: number;
};
export declare function resolveRung(name: string, rung: SizeRecipe, read: () => {
    font?: {
        size?: Record<string, unknown>;
        lineHeight?: Record<string, unknown>;
    };
    tokens?: {
        space?: Record<string, unknown>;
    };
}, getVariableValue: (value: unknown) => unknown, warn?: (message: string) => void): ResolvedSizing | undefined;
//# sourceMappingURL=sizingRules.d.ts.map