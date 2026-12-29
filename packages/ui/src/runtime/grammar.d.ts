export { namedCssColors } from '../../../core/src/color/namedCssColors'
export {
  type GrammarSourceConfig,
  isContainerSizeQueryText,
  grammarPlatformNames,
} from '../../../core/src/style/config/view'
export {
  type ClauseIdentityErrorCode,
  type ClauseIdentityHandler,
  reduceFlatValueIdentity,
} from '../../../core/src/style/parse/clauseIdentity'
export { parseFlatValueProduction as parseFlatValue } from '../../../core/src/style/parse/scanFlatValue'
export { grammarMaxNonPlatformDepth } from '../../../core/src/style/parse/valueTypes'
export {
  type CoreStateModifierName,
  canonicalStateModifierNames,
  stateModifierSelectors,
} from '../../../core/src/style/vocabulary/states'
export {
  type CompiledModifierVocabulary,
  compileModifierVocabulary,
  isRootThemeName,
  modifierKindMedia,
  modifierKindPlatform,
  modifierKindState,
  modifierKindTheme,
} from '../../../core/src/style/vocabulary/modifiers'
export { unitlessNumberProperties } from '../../../core/src/style/vocabulary/unitlessNumbers'
export {
  type TransformAccumulator,
  addTransformValue,
  createTransformAccumulator,
  finalizeTransformAccumulator,
  getTransformPartKeys,
  removeTransformValue,
} from '../../../core/src/style/expand/families/transformAccumulator'
export const configRevisionSymbol: unique symbol
