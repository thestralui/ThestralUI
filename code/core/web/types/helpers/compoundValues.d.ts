export declare const propertyKind: (key: string) => number;
export declare function compositeValue<Context>(property: string, raw: string, context: Context, resolve: (context: Context, key: string, value: string) => unknown): string | undefined;
export declare function normalizeTransition(raw: string, shorthands: Record<string, string | undefined>, canonicalTransitionProperty: (name: string) => string): string;
export declare const embeddedTokens: (raw: string, resolve: (word: string) => any) => string;
//# sourceMappingURL=compoundValues.d.ts.map