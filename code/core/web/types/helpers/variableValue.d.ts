import type { TokensParsed, Variable } from '../types.js';
export declare const isUnitlessVariableKey: (key: string) => boolean;
export declare function qualifiedToken(tokens: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>, name: string): Variable | undefined;
export declare const findVariableToken: (tokensParsed: TokensParsed, name: string) => Variable | undefined;
//# sourceMappingURL=variableValue.d.ts.map