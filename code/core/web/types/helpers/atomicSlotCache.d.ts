/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */
import { type StyleObject } from '@thestralui/helpers';
import type { GetStyleState } from '../types.js';
export declare const canGenerateCSS: boolean;
export type DirectAtomicState = GetStyleState & {
    flatAtomics?: Map<string, StyleObject>;
};
export type AtomicSlotEntry = [
    property: string,
    value: any,
    condition: number,
    identity: string,
    selector: string,
    wrappers: readonly string[] | undefined,
    original?: any,
    flags?: number,
    lifecycle?: boolean,
    baseVariant?: boolean
];
export type SlotIdentity = [
    identifier: string,
    rules: string[],
    value: any,
    styleObject?: unknown
];
export declare function getShortProp(key: string): string;
export declare function createAtomicSlotCache(): {
    buildAtomicSlotCSS: (atomicKey: string, entries: readonly AtomicSlotEntry[], signature: string) => SlotIdentity;
    register: (state: DirectAtomicState, atomicKey: string, entries: readonly AtomicSlotEntry[], normalize: (value: any, property: string) => any) => void;
} | undefined;
export declare function createAtomicRules(identifier: string, property: string, value: any, condition?: string, wrappers?: readonly string[], direct?: boolean | 2, classRepetitions?: number): string[];
//# sourceMappingURL=atomicSlotCache.d.ts.map