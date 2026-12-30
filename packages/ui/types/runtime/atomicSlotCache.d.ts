import { type StyleObject } from '@thestralui/core/style/to-css/types';
import { type AtomicSlotEntry, type SlotIdentity } from '@thestralui/core/style/to-css/atomicRules';
export { getShortProp, type AtomicSlotEntry, type SlotIdentity, } from '@thestralui/core/style/to-css/atomicRules';
export declare const canGenerateCSS: boolean;
export type DirectAtomicState = {
    classNames: Record<string, string>;
    flatAtomics?: Map<string, StyleObject>;
};
export declare function createAtomicSlotCache(): {
    buildAtomicSlotCSS: (atomicKey: string, entries: readonly AtomicSlotEntry[], signature: string) => SlotIdentity;
    register: (state: DirectAtomicState, atomicKey: string, entries: readonly AtomicSlotEntry[], normalize: (value: any, property: string) => any) => void;
} | undefined;
//# sourceMappingURL=atomicSlotCache.d.ts.map