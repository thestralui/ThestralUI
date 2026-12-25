import type { GetStyleState } from '../types.js';
export type Condition = [
    value: number,
    platformRank: number,
    key: string,
    selector: string,
    theme: string,
    wrappers: string[],
    atoms: string[],
    ranks: number[]
] & {
    problem?: string;
};
export declare const conditionValue = 0;
export declare const conditionKey = 2;
export declare const conditionSelector = 3;
export declare const conditionTheme = 4;
export declare const conditionWrappers = 5;
export declare const conditionExitFlag = 8;
export declare const conditionResolvedFlag = 16;
export declare const conditionPlatformPseudoFlag = 32;
export declare function setConditionUnresolved(condition: Condition, name?: string): void;
/** pack the accumulated cursor into the condition number, enforcing depth */
export declare function commitCondition(condition: Condition): number;
export declare function conditionFromKey(state: GetStyleState, key: string, parent?: Condition | null): Condition;
export declare function classifyConditionalObject(value: Record<string, any>, state: GetStyleState | null, isChain?: (chain: string) => boolean, firstCondition?: Condition): number;
//# sourceMappingURL=styleCondition.d.ts.map