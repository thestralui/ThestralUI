import type { ConditionModifier } from '../resolve/conditions.js';
export declare function compileConditionModifiers(modifiers: Readonly<Record<string, number>>, mediaQueries: Readonly<Record<string, string>>, { canonicalStateModifierNames, stateModifierSelectors, modifierKindState, modifierKindMedia, modifierKindPlatform, platformMatches, isContainerSizeQueryText, }: {
    canonicalStateModifierNames: readonly string[];
    stateModifierSelectors: readonly string[];
    modifierKindState: number;
    modifierKindMedia: number;
    modifierKindPlatform: number;
    platformMatches: (name: string) => boolean;
    isContainerSizeQueryText: (query: string) => boolean;
}): {
    conditionModifiers: Record<string, ConditionModifier | null>;
    resolveScopedCondition: (authored: string) => ConditionModifier | null;
};
//# sourceMappingURL=conditionModifiers.d.ts.map