import type { GenericVariantDefinitions } from './types/types'
import { styledDynamicSymbol } from './types/types'
import { mergeVariants as merge } from '../../../core/src/style/resolve/variants'

export const mergeVariants = (
  parentVariants?: GenericVariantDefinitions | Record<string, any>,
  ourVariants?: GenericVariantDefinitions | Record<string, any>,
  level = 0
) => merge(styledDynamicSymbol, parentVariants, ourVariants, level)
