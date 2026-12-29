import { addTransformValue, finalizeTransformAccumulator, parseFlatValue, type CompiledModifierVocabulary } from '@thestralui/style-grammar/runtime';
import type { StaticConfig, ThestralUIInternalConfig } from '../types.js';
import { resolveVariableValue } from './resolveVariableValue.js';
import type { MakeStylePiece } from '../style.js';
import type { StyleStaticConfig } from './styleStaticConfig.js';
import { styleSlot, webStyleProperty } from './styleSlot.js';
export { getConfigRevisionState } from './configRevisionState.js';
import { conditionFromKey } from './styleCondition.js';
import { createConfiguredValueResolver } from './configuredValue.js';
import { createAtomicSlotCache } from './atomicSlotCache.js';
import { type RuntimeTokenCategory } from './tokenCategories.js';
import { expandSafeAreaValue } from './resolveSafeArea.js';
import { resolveSafeAreaVariable } from './resolveSafeAreaVariable.js';
import type { ConditionModifier } from './conditionRules.js';
import { type ConfigRevisionSnapshot } from './revisionSnapshot.js';
export type { ConfigRevisionParts, ConfigRevisionSnapshot } from './revisionSnapshot.js';
declare const webStylePiece: {
    styleSlot: typeof styleSlot;
    webStyleProperty: typeof webStyleProperty;
    addTransformValue: typeof addTransformValue;
    finalizeTransformAccumulator: typeof finalizeTransformAccumulator;
    normalizeValue: (value: any, property: string) => any;
    condition: typeof conditionFromKey;
    resolveVariableValue: typeof resolveVariableValue;
};
export interface ConfigRevisionState {
    componentStyles?: WeakMap<StaticConfig, StyleStaticConfig>;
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
    styleStaticConfig(staticConfig: StaticConfig, conf: ThestralUIInternalConfig, validStyles: Readonly<Record<string, boolean>>, makePiece: MakeStylePiece): StyleStaticConfig;
    webStylePiece?: typeof webStylePiece;
    propertyKind(property: string): number;
    compositeValue(property: string, raw: string, context: any, resolve: (context: any, property: string, raw: string) => any): string | undefined;
    normalizeTransition(value: string): string;
    embeddedTokens(value: string, resolve: (token: string) => any): string;
    snapshot?: ConfigRevisionSnapshot;
}
export declare function prepareConfigRevision(config: ThestralUIInternalConfig): ConfigRevisionState;
export declare function getConfigRevisionSnapshot(config: ThestralUIInternalConfig): ConfigRevisionSnapshot;
//# sourceMappingURL=grammarConfig.d.ts.map