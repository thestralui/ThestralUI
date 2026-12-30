export {
  canonicalClauseModifier,
  isModifierName,
  reduceFlatValueIdentity,
  type ClauseIdentityErrorCode,
  type ClauseIdentityHandler,
} from '../parse/clauseIdentity'
export {
  clauseSubjectClassRepetitions,
  createClausePrecedenceOrder,
  getClausePrecedenceKeyFromKinds,
  grammarMaxNonPlatformDepth,
  type ClausePrecedenceKey,
  type ClausePrecedenceOrder,
} from '../resolve/clausePrecedence'
export {
  createGrammarConfigView,
  grammarPlatformNames,
  isContainerSizeQueryText,
  type GrammarSourceConfig,
} from '../config/view'
export { mergeFlatValues } from '../resolve/mergeFlatValues'
export { namedCssColors } from '../../color/namedCssColors'
export {
  compileModifierVocabulary,
  isRootThemeName,
  modifierKindMedia,
  modifierKindPlatform,
  modifierKindState,
  modifierKindTheme,
  type CompiledModifierKind,
  type CompiledModifierVocabulary,
} from '../vocabulary/modifiers'
export {
  borderSideSuffix,
  getTokenCategory,
  insetAxisProps,
  percentUtilityProps,
  radiusCornerProps,
  sizeUtilityProps,
} from '../vocabulary/utilityProps'
export { splitColorOpacitySuffix, type ColorOpacitySuffix } from '../parse/colorOpacity'
export { getSafeAreaEdge, safeAreaVariableNames } from '../expand/safeAreaVariables'
export {
  parseFlatValueChecked as parseFlatValue,
  scanFlatValue,
  type FlatScanErrorCode,
  type FlatValueHandler,
  type ParsedFlatValue,
} from '../parse/scanFlatValue'
export {
  canonicalStateModifierNames,
  stateModifierSelectors,
  type CoreStateModifierName,
} from './stateModifiers'
export type { NativeTransitionTarget } from '../expand/transition/transitionNative'
export {
  bounceToDampingRatio,
  dampingRatioToBounce,
  springFromDurationBounce,
  springPosition,
  springSettleTime,
  springToDurationBounce,
  springToLinearEasing,
  type SpringCanonical,
  type SpringPhysics,
} from '../../motion/spring'
export {
  addTransformValue,
  cloneTransformAccumulator,
  createTransformAccumulator,
  finalizeTransformAccumulator,
  getTransformPartKeys,
  removeTransformValue,
  type TransformAccumulator,
} from '../expand/families/transformAccumulator'
export { unitlessNumberProperties } from '../vocabulary/unitlessNumbers'
export {
  getTokenCategoryName,
  propToTokenCategoryCode,
  tokenCategoryColor,
  tokenCategoryFontFamily,
  tokenCategoryFontSize,
  tokenCategoryFontWeight,
  tokenCategoryLetterSpacing,
  tokenCategoryLineHeight,
  tokenCategoryNames,
  tokenCategoryRadius,
  tokenCategorySize,
  tokenCategorySpace,
  tokenCategoryZIndex,
  type TokenCategoryCode,
  type TokenCategoryName,
} from '../vocabulary/token-categories'
export type { ModifierKind, ParsedValue } from '../parse/valueTypes'

export const configRevisionSymbol: unique symbol = Symbol.for(
  'thestralui.configRevision'
) as any
