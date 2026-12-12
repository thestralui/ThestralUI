import type { GetStyleState } from '../types.js';
import type { Condition } from './styleCondition.js';
export declare function webShadow(offset: {
    width?: number;
    height?: number;
} | undefined, radius: any, color: string): string;
export declare function webFlex(value: number, compat: string | undefined): string | number;
export declare function writeWebTransform(state: GetStyleState, property: string, value: any, cursor: Condition | null, originalValue: unknown, contextOnly: boolean, emit: (state: GetStyleState, property: string, value: any, cursor: Condition | null, originalValue: unknown, contextOnly: boolean) => void): void;
//# sourceMappingURL=webStyleValues.d.ts.map