/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */
import { type StyleObject } from './helpers.js';
import type { GetStyleState, ViewStyleObject } from './types/types.js';
export { styleToCSS } from './styleToCSS.js';
import { type DirectAtomicState, type AtomicSlotEntry, type SlotIdentity } from '../runtime/atomicSlotCache.js';
export type { AtomicSlotEntry, SlotIdentity } from '../runtime/atomicSlotCache.js';
export declare function registerAtomicSlot(state: DirectAtomicState & GetStyleState, atomicKey: string, entries: readonly AtomicSlotEntry[]): void;
export declare function flushDirectStyles(state: GetStyleState, clear?: boolean): void;
export declare function addComposition(state: GetStyleState, property: 'translate' | 'scale'): void;
export declare function getCSSStylesAtomic(style: ViewStyleObject): StyleObject[];
export declare function getCSSStyleAtomic(key: string, val: any, condition?: string, wrappers?: readonly string[], identity?: string, direct?: boolean, identityKey?: string, classRepetitions?: number): StyleObject | undefined;
export declare function buildAtomicSlotCSS(atomicKey: string, entries: readonly AtomicSlotEntry[], signature: string): SlotIdentity | undefined;
//# sourceMappingURL=getCSSStylesAtomic.d.ts.map