import type { Variable } from '../config/schema.js';
export declare const isUnitlessVariableKey: (key: string) => boolean;
export declare function qualifiedToken(tokens: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>, name: string): Variable | undefined;
export declare const findVariableToken: (tokensParsed: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>, name: string, onAmbiguous?: (category: string) => void) => Variable | undefined;
//# sourceMappingURL=variableValue.d.ts.map