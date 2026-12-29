import type { CreateTokens, Variable } from './types/types.js';
export declare function createTokens<T extends CreateTokens>(tokens: T): MakeTokens<T>;
type NormalizeTokens<A> = {
    [Key in keyof A as Key extends number ? `${Key}` : Key]: A[Key] extends Variable ? A[Key] : Variable<A[Key] extends {
        needsPx: boolean;
        val: infer V;
    } ? V : A[Key]>;
};
type MakeTokens<T extends CreateTokens> = {
    [Key in keyof T]: NormalizeTokens<T[Key]>;
};
export {};
//# sourceMappingURL=createTokens.d.ts.map