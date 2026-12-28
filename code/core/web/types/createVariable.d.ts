export { isVariable } from './helpers/resolveVariableValue.js';
import type { TokenCategories, Variable } from './types.js';
import { type VariableIn } from './helpers/tokenRules.js';
export { px } from './helpers/tokenRules.js';
export declare const createVariable: <A extends string | number | Variable = any>(props: VariableIn<A>, skipHash?: boolean) => Variable<A>;
export declare function variableToString(vrble?: any, getValue?: boolean): any;
export declare function getVariable(nameOrVariable: Variable | string | any, group?: TokenCategories): any;
export declare const setDidGetVariableValue: (val: boolean) => boolean;
export declare const didGetVariableValue: () => boolean;
export declare function getVariableValue(v: Variable | any, group?: TokenCategories): any;
export declare const createCSSVariable: (nameProp: string, includeVar?: boolean) => string;
//# sourceMappingURL=createVariable.d.ts.map