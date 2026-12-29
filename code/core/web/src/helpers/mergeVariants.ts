import type { GenericVariantDefinitions } from '../types'
import { styledDynamicSymbol } from '../types'
import { mergeVariants as merge } from './variantRules'

export const mergeVariants = (
  parentVariants?: GenericVariantDefinitions | Record<string, any>,
  ourVariants?: GenericVariantDefinitions | Record<string, any>,
  level = 0
) => merge(styledDynamicSymbol, parentVariants, ourVariants, level)
