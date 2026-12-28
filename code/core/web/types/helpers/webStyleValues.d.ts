import type { GetStyleState } from '../types.js';
import type { Condition } from './styleCondition.js';
export { webFlex, webShadow } from './cssValues.js';
export declare function writeWebTransform(state: GetStyleState, property: string, value: any, cursor: Condition | null, originalValue: unknown, contextOnly: boolean, emit: (state: GetStyleState, property: string, value: any, cursor: Condition | null, originalValue: unknown, contextOnly: boolean) => void): void;
//# sourceMappingURL=webStyleValues.d.ts.map