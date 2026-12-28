export interface UnitContext {
    windowWidth: number;
    windowHeight: number;
    fontScale: number;
    remBaseFontSize: number;
    containerWidth: number;
    containerHeight: number;
    percentageBase?: number;
    elementFontSize: number;
    isFontSizeProp: boolean;
}
export declare function isDynamicUnitValue(value: unknown): boolean;
export declare function resolveSingleUnit(val: string, ctx: UnitContext): number;
export declare function resolveClamp(val: string, ctx: UnitContext): number;
export declare function resolveLength(trimmed: string, ctx: UnitContext): number;
export declare function remToPixels(value: string, baseFontSize: number, scale: number): number;
/**
 * Checks if a value is a strict rem string (e.g. "1.5rem", "-0.5rem")
 */
export declare function isRemValue(value: unknown): value is string;
//# sourceMappingURL=nativeUnits.d.ts.map