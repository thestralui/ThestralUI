export type HSL = {
    h: number;
    s: number;
    l: number;
};
/** callback receives hsl and 1-based index, returns adjusted hsl */
export type AdjustFn = (hsl: HSL, index: number) => HSL;
/** parse hsl string to HSL object */
export declare function parseHSL(str: string): HSL | null;
/** parse hex color to HSL object */
export declare function parseHex(str: string): HSL | null;
/** parse any color format to HSL */
export declare function parseColor(str: string): HSL | null;
export declare function hslToString(hsl: HSL): string;
/** adjust a palette of colors (hsl or hex) using a callback */
export declare function adjustPalette(palette: Record<string, string>, fn: AdjustFn): Record<string, string>;
type SingleAdjustment = {
    light?: AdjustFn;
    dark?: AdjustFn;
};
export type PaletteAdjustments<T extends Record<string, any>> = {
    [K in keyof T]?: SingleAdjustment;
} & {
    /** fallback for themes not explicitly listed */
    default?: SingleAdjustment;
};
/**
 * Adjust color palettes using callback functions.
 *
 * @example
 * const adjusted = adjustPalettes(defaultChildrenThemes, {
 *   default: {
 *     light: (hsl, i) => ({ ...hsl, s: hsl.s * 0.8 }),
 *     dark: (hsl, i) => ({ ...hsl, s: hsl.s * 0.5, l: hsl.l * 0.9 }),
 *   },
 *   yellow: {
 *     light: (hsl, i) => ({ ...hsl, s: hsl.s * 0.5 }),
 *   },
 * })
 */
export declare function adjustPalettes<T extends Record<string, {
    light: Record<string, string>;
    dark: Record<string, string>;
}>>(themes: T, adjustments: PaletteAdjustments<T>): T;
export {};
//# sourceMappingURL=palette.d.ts.map