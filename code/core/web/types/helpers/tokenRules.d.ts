import type { CreateTokens, PxValue, Variable, ResolveVariableAs } from './styleSchema.js';
export declare function isVariable(v: Variable | any): v is Variable;
export declare function resolveTokenValue(native: boolean, key: string, valOrVar: Variable | any, resolveValues?: ResolveVariableAs): any;
export type VariableIn<A = any> = Pick<Variable<A>, 'key' | 'name' | 'val'>;
export declare const createTokenVariable: <A extends string | number | Variable = any>(props: VariableIn<A>, skipHash: boolean, isWeb: boolean, cssPrefix: string, simpleHash: (name: string, length: number) => string) => Variable<A>;
export declare function stringifyVariable(isWeb: boolean, vrble?: any, getValue?: boolean): any;
/**
 * Helper function to mark a token value as needing px units.
 * Usage: px(100) creates a token that will become "100px" on web, 100 on native.
 *
 * @param value - The numeric value
 * @returns A special object that indicates this value needs px units
 */
export declare function px(value: number): PxValue;
export declare function validateNoTrueTokenKeys(tokens: CreateTokens): void;
export type DeepTokenObject<Val extends string | number = any> = {
    [key: string]: Val | DeepTokenObject<Val>;
};
export type DeepVariableObject<A extends DeepTokenObject> = {
    [Key in keyof A]: A[Key] extends string | number ? Variable<A[Key]> : A[Key] extends DeepTokenObject ? DeepVariableObject<A[Key]> : never;
};
export declare function buildTokenTree<A extends DeepTokenObject>(tokens: A, parentPath: string, isWeb: boolean, simpleHash: (name: string, length: number | 'strict') => string, createVariable: <V extends string | number | Variable>(input: VariableIn<V>) => Variable<V>, createVariables: (tokens: DeepTokenObject, name: string) => unknown): DeepVariableObject<A>;
//# sourceMappingURL=tokenRules.d.ts.map