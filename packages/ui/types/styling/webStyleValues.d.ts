import type { GetStyleState } from './types/types.js';
import type { Condition } from './styleCondition.js';
export { webFlex, webShadow } from '@thestralui/core/style/to-css/values';
export declare function flushDirectStyles(state: GetStyleState, clear?: boolean): void;
export declare function addComposition(state: GetStyleState, property: 'translate' | 'scale'): void;
export declare function writeWebTransform(state: GetStyleState, property: string, value: any, cursor: Condition | null, originalValue: unknown, contextOnly: boolean, emit: (state: GetStyleState, property: string, value: any, cursor: Condition | null, originalValue: unknown, contextOnly: boolean) => void): void;
//# sourceMappingURL=webStyleValues.d.ts.map