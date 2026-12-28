import type { GetStyleState } from '../types.js';
import { type Condition } from './conditionRules.js';
export { type Condition, conditionValue, conditionKey, conditionSelector, conditionTheme, conditionWrappers, conditionExitFlag, conditionResolvedFlag, conditionPlatformPseudoFlag, } from './conditionRules.js';
export declare function setConditionUnresolved(condition: Condition, name?: string): void;
export declare function commitCondition(condition: Condition): number;
export declare function conditionFromKey(state: GetStyleState, key: string, parent?: Condition | null): Condition;
export declare function classifyConditionalObject(value: Record<string, any>, state: GetStyleState | null, isChain?: (chain: string) => boolean, firstCondition?: Condition): number;
//# sourceMappingURL=styleCondition.d.ts.map