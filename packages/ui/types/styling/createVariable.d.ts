export { isVariable } from './resolveVariableValue.js';
import type { TokenCategories, Variable } from './types/types.js';
import { type VariableIn } from '@thestralui/core/style/config/tokens';
export { px } from '@thestralui/core/style/config/tokens';
export declare const createVariable: <A extends string | number | Variable = any>(props: VariableIn<A>, skipHash?: boolean) => Variable<A>;
export declare function variableToString(vrble?: any, getValue?: boolean): any;
export declare function getVariable(nameOrVariable: Variable | string | any, group?: TokenCategories): any;
export declare const setDidGetVariableValue: (val: boolean) => boolean;
export declare const didGetVariableValue: () => boolean;
export declare function getVariableValue(v: Variable | any, group?: TokenCategories): any;
export declare const createCSSVariable: (nameProp: string, includeVar?: boolean) => string;
//# sourceMappingURL=createVariable.d.ts.map