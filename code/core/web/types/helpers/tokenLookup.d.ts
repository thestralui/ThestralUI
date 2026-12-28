import type { Variable } from './styleSchema.js';
export declare const isUnitlessVariableKey: (key: string) => boolean;
export declare function qualifiedToken(tokens: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>, name: string): Variable | undefined;
export declare const findVariableToken: (tokensParsed: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>, name: string, warnOnce?: (id: string, message: string) => void) => Variable | undefined;
//# sourceMappingURL=tokenLookup.d.ts.map