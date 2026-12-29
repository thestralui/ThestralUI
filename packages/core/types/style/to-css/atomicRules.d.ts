/**
 * Some parts adapted from react-native-web
 * Copyright (c) Nicolas Gallagher licensed under the MIT license.
 */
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
export declare function directStyleSignature(property: string, value: unknown, conditionKey?: string): string;
export declare function getShortProp(key: string): string;
export declare function sharedProperty(entries: readonly AtomicSlotEntry[]): string | undefined;
export declare function emitAtomicSlot(atomicKey: string, entries: readonly AtomicSlotEntry[], hash: string): SlotIdentity;
export declare function compositionRule(property: 'translate' | 'scale'): {
    identifier: string;
    rules: string[];
    value: string;
};
export declare function atomicRule(key: string, value: any, shortProp: string, hash: string, condition: string, wrappers: readonly string[] | undefined, direct: boolean | 2, classRepetitions: number, shorthand: boolean): [string, any, string, undefined, string[]];
//# sourceMappingURL=atomicRules.d.ts.map