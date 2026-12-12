import { addTransformValue, finalizeTransformAccumulator, parseFlatValue, type CompiledModifierVocabulary } from '@thestralui/style-grammar/runtime';
import type { StaticConfig, ThestralUIInternalConfig } from '../types.js';
import { resolveVariableValue } from './resolveVariableValue.js';
import type { createStylePiece } from '../style.js';
import type { StyleStaticConfig } from './styleStaticConfig.js';
import { styleSlot, webStyleProperty } from './styleSlot.js';
export { getConfigRevisionState } from './configRevisionState.js';
import { conditionFromKey } from './styleCondition.js';
import { createConfiguredValueResolver } from './configuredValue.js';
import { createAtomicSlotCache } from './atomicSlotCache.js';
import { type RuntimeTokenCategory } from './tokenCategories.js';
import { expandSafeAreaValue } from './resolveSafeArea.js';
import { resolveSafeAreaVariable } from './resolveSafeAreaVariable.js';
declare function cssValue(value: any, property: string): any;
declare const webStylePiece: {
    styleSlot: typeof styleSlot;
    webStyleProperty: typeof webStyleProperty;
    addTransformValue: typeof addTransformValue;
    finalizeTransformAccumulator: typeof finalizeTransformAccumulator;
    normalizeValue: typeof cssValue;
    condition: typeof conditionFromKey;
    resolveVariableValue: typeof resolveVariableValue;
};
export type ConfigRevisionPart = 'media' | 'themeNames' | 'themeVariables' | 'tokens' | 'fonts' | 'shorthands';
export type ConfigRevisionParts = Readonly<Record<ConfigRevisionPart, string>>;
export interface ConfigRevisionSnapshot {
    revision: string;
    parts: ConfigRevisionParts;
}
export interface ConfigRevisionState {
    revision: number;
    modifiers: CompiledModifierVocabulary;
    mediaQueries: Readonly<Record<string, string>>;
    resolveCondition(name: string): ConditionModifier | null;
    tokenCategory(property: string): RuntimeTokenCategory | undefined;
    expandSafeArea: typeof expandSafeAreaValue;
    safeAreaVariable: typeof resolveSafeAreaVariable;
    atomicSlots?: ReturnType<typeof createAtomicSlotCache>;
    configuredValue: ReturnType<typeof createConfiguredValueResolver>;
    parseFlatValue: typeof parseFlatValue;
    styleStaticConfig(staticConfig: StaticConfig, conf: ThestralUIInternalConfig, validStyles: Readonly<Record<string, boolean>>, makePiece: typeof createStylePiece): StyleStaticConfig;
    webStylePiece?: typeof webStylePiece;
    propertyKind(property: string): number;
    compositeValue(property: string, raw: string, context: any, resolve: (context: any, property: string, raw: string) => any): string | undefined;
    normalizeTransition(value: string): string;
    embeddedTokens(value: string, resolve: (token: string) => any): string;
    snapshot?: ConfigRevisionSnapshot;
}
export type ConditionModifier = [
    name: string,
    kind: number,
    rank: number,
    selectorOrQuery?: string,
    groupOrSize?: string,
    containerName?: string,
    platformActive?: boolean
];
export declare function prepareConfigRevision(config: ThestralUIInternalConfig): ConfigRevisionState;
export declare function getConfigRevisionSnapshot(config: ThestralUIInternalConfig): ConfigRevisionSnapshot;
//# sourceMappingURL=grammarConfig.d.ts.map