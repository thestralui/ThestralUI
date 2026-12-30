export { canonicalClauseModifier, isModifierName, reduceFlatValueIdentity, type ClauseIdentityErrorCode, type ClauseIdentityHandler, } from '../parse/clauseIdentity.js';
export { clauseSubjectClassRepetitions, createClausePrecedenceOrder, getClausePrecedenceKeyFromKinds, grammarMaxNonPlatformDepth, type ClausePrecedenceKey, type ClausePrecedenceOrder, } from '../resolve/clausePrecedence.js';
export { createGrammarConfigView, grammarPlatformNames, isContainerSizeQueryText, type GrammarSourceConfig, } from '../config/view.js';
export { mergeFlatValues } from '../resolve/mergeFlatValues.js';
export { namedCssColors } from '../../color/namedCssColors.js';
export { compileModifierVocabulary, isRootThemeName, modifierKindMedia, modifierKindPlatform, modifierKindState, modifierKindTheme, type CompiledModifierKind, type CompiledModifierVocabulary, } from '../vocabulary/modifiers.js';
export { borderSideSuffix, getTokenCategory, insetAxisProps, percentUtilityProps, radiusCornerProps, sizeUtilityProps, } from '../vocabulary/utilityProps.js';
export { splitColorOpacitySuffix, type ColorOpacitySuffix } from '../parse/colorOpacity.js';
export { getSafeAreaEdge, safeAreaVariableNames } from '../expand/safeAreaVariables.js';
export { parseFlatValueChecked as parseFlatValue, scanFlatValue, type FlatScanErrorCode, type FlatValueHandler, type ParsedFlatValue, } from '../parse/scanFlatValue.js';
export { canonicalStateModifierNames, stateModifierSelectors, type CoreStateModifierName, } from './stateModifiers.js';
export type { NativeTransitionTarget } from '../expand/transition/transitionNative.js';
export { bounceToDampingRatio, dampingRatioToBounce, springFromDurationBounce, springPosition, springSettleTime, springToDurationBounce, springToLinearEasing, type SpringCanonical, type SpringPhysics, } from '../../motion/spring.js';
export { addTransformValue, cloneTransformAccumulator, createTransformAccumulator, finalizeTransformAccumulator, getTransformPartKeys, removeTransformValue, type TransformAccumulator, } from '../expand/families/transformAccumulator.js';
export { unitlessNumberProperties } from '../vocabulary/unitlessNumbers.js';
export { getTokenCategoryName, propToTokenCategoryCode, tokenCategoryColor, tokenCategoryFontFamily, tokenCategoryFontSize, tokenCategoryFontWeight, tokenCategoryLetterSpacing, tokenCategoryLineHeight, tokenCategoryNames, tokenCategoryRadius, tokenCategorySize, tokenCategorySpace, tokenCategoryZIndex, type TokenCategoryCode, type TokenCategoryName, } from '../vocabulary/token-categories.js';
export type { ModifierKind, ParsedValue } from '../parse/valueTypes.js';
export declare const configRevisionSymbol: unique symbol;
//# sourceMappingURL=runtime.d.ts.map