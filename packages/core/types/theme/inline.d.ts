import type { Variable, VariableValIn } from '../style/config/schema.js';
type InlineValues = {
    values?: Partial<Record<string, VariableValIn>>;
    themes?: Partial<Record<string, Partial<Record<string, VariableValIn>>>>;
};
export declare const schemePrefix: RegExp;
export declare const getThemedBucketNames: (themes: InlineValues['themes']) => string[];
export declare const cycleDroppedKeys: (props: InlineValues, allowed?: Set<string>) => Set<string> | null;
export declare const serializeInlineValue: (value: VariableValIn) => string;
export declare function inlineValuesKey(inline: InlineValues): string;
export declare function inlineSchemes(inline: InlineValues, matched: string[] | undefined, activeScheme: string): {
    effective: {
        [x: string]: VariableValIn;
    };
    opposite: {
        [x: string]: VariableValIn;
    };
};
export declare function inlineResolver(parentTheme: Record<string, Variable>, keySet: ReadonlySet<string>, dropped: ReadonlySet<string> | null, native: boolean, lookup: (name: string) => Variable | undefined): (keyIn: string, map: Record<string, VariableValIn>) => unknown;
export {};
//# sourceMappingURL=inline.d.ts.map