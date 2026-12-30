import type { GetStyleState } from './types/types.js';
import { type Condition } from '@thestralui/core/style/resolve/conditions';
export { type Condition, conditionValue, conditionKey, conditionSelector, conditionTheme, conditionWrappers, conditionExitFlag, conditionResolvedFlag, conditionPlatformPseudoFlag, } from '@thestralui/core/style/resolve/conditions';
export declare function setConditionUnresolved(condition: Condition, name?: string): void;
export declare function commitCondition(condition: Condition): number;
export declare function conditionFromKey(state: GetStyleState, key: string, parent?: Condition | null): Condition;
export declare function classifyConditionalObject(value: Record<string, any>, state: GetStyleState | null, isChain?: (chain: string) => boolean, firstCondition?: Condition): number;
//# sourceMappingURL=styleCondition.d.ts.map