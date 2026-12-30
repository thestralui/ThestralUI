import type { GenericSizing } from '../config/schema.js';
export declare function hasDynamicMarker(value: unknown, marker: symbol): boolean;
export declare function dynamicEnvironment<Font, Tokens, Theme>(state: {
    fontFamily?: string;
    props: Record<string, any>;
    context?: {
        largeText?: boolean;
    };
    theme: Theme;
    conf: {
        tokensParsed: Tokens;
        sizing?: GenericSizing;
        defaultFontToken: string;
    };
}, fonts: Record<string, Font>, defaultSizing: GenericSizing, getVariableValue: (value: unknown) => any, defaultFont: () => unknown, trackTextScale: () => void): {
    readonly largeText: boolean;
    fonts: Record<string, Font>;
    tokens: Tokens;
    theme: Theme;
    sizing: {
        default: string;
        sizes: Record<string, import("../config/schema.js").SizeRecipe>;
    };
    readonly fontFamily: any;
    readonly font: Font;
};
//# sourceMappingURL=dynamic.d.ts.map