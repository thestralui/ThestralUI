import type { Variable } from '../config/schema.js';
export declare function lookupReference(name: string, property: string, tokens: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>, fonts: Record<string, any>, fontFamily: string | undefined, defaultFontToken: string, theme: Record<string, any> | undefined, themes: Record<string, Record<string, any>>, themeName: string | undefined, tokenCategory: (property: string) => string | undefined): {
    value: any;
    fromTheme: boolean;
    lookupName: string;
};
//# sourceMappingURL=configuredValue.d.ts.map