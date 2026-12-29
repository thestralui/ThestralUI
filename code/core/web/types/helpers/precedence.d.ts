import { type Condition } from './conditionRules.js';
import type { AtomicSlotEntry } from './atomicRules.js';
type GenericProps = Record<string, any>;
export declare const mergeProps: (defaultProps: object, props: object) => GenericProps;
export declare const mergeComponentProps: (web: boolean, defaultProps: object | null | undefined, contextProps: object | null | undefined, props: object) => readonly [object, null] | readonly [GenericProps, GenericProps | null];
export declare const sourceLayerStyle = 4;
export declare const recordInline = 1;
export declare const recordCSS = 16;
export declare const recordDefault = 8;
export declare function writeStyleSlot(slots: Map<string, AtomicSlotEntry[]>, slot: string, source: AtomicSlotEntry, sourceLayer: number): void;
export declare const recordNormalize = 2;
export declare const recordRetract = 4;
export declare function recordContribution(slots: Map<string, AtomicSlotEntry[]>, property: string, value: any, cursor: Condition | null, original: any, flags: number, conditionOverride: number, sourceLayer: number, variantOutput: boolean | undefined, inline: boolean | undefined, native: boolean, canGenerateCSS: boolean, classes: boolean | undefined): void;
export declare function resolveStyleSlots<State>(slots: Map<string, AtomicSlotEntry[]>, classes: boolean | undefined, capture: Map<string, AtomicSlotEntry[]> | undefined, state: State, register: (state: State, property: string, entries: AtomicSlotEntry[]) => void, inline: (winner: AtomicSlotEntry) => void): void;
export declare function claimStyleLayer<State>(layers: Map<string, number>, slots: Map<string, AtomicSlotEntry[]> | undefined, layer: number, variantOutput: boolean | undefined, property: string, conditional: boolean, web: boolean, state: State, clear: (state: State, property: string) => void): boolean;
export declare function styleGroup(property: string, propertyKind: number): string;
export declare function clearStyleSlot(slots: Map<string, AtomicSlotEntry[]>, atomicKey: string, slot: string): void;
export {};
//# sourceMappingURL=precedence.d.ts.map