import { type StyleObject } from '@thestralui/helpers';
import type { GetStyleState } from '../types.js';
import { type AtomicSlotEntry, type SlotIdentity } from './atomicRules.js';
export { getShortProp, type AtomicSlotEntry, type SlotIdentity } from './atomicRules.js';
export declare const canGenerateCSS: boolean;
export type DirectAtomicState = GetStyleState & {
    flatAtomics?: Map<string, StyleObject>;
};
export declare function createAtomicSlotCache(): {
    buildAtomicSlotCSS: (atomicKey: string, entries: readonly AtomicSlotEntry[], signature: string) => SlotIdentity;
    register: (state: DirectAtomicState, atomicKey: string, entries: readonly AtomicSlotEntry[], normalize: (value: any, property: string) => any) => void;
} | undefined;
//# sourceMappingURL=atomicSlotCache.d.ts.map