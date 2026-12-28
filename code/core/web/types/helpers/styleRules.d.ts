export declare function isValidStyleKey(key: string, validStyles: Record<string, boolean>): boolean;
export declare function effectiveLifecycleKeys(keys?: Set<string>): Set<string> | undefined;
export declare function numericUnitValue(value: string, first: string, second: string): number;
export declare function resolveNumericValue(value: string): string | number;
export declare function partitionStyleProps(shorthands: Record<string, string | undefined>, stylePropsAll: object, props: object, options?: {
    expandShorthands?: boolean;
    filter?: Readonly<Record<string, unknown>> | ((key: string, value: unknown, originalKey: string, isStyleProp: boolean) => boolean);
}): Record<string, unknown>[];
//# sourceMappingURL=styleRules.d.ts.map