import { createVariable } from '../createVariable'
import type { GenericVariables, TokensParsed, Variable } from '../types/types'
import { findVariableToken } from './variableValue'
import { getAuthoredThemeScheme } from './themes'
import { warnOnce } from '../../runtime/warnOnce'
import { mergeConfigVariablesIntoTheme as merge } from '../../../../core/src/theme/configVariables'

export function mergeConfigVariablesIntoTheme(
  theme: Record<string, Variable>,
  themeName: string,
  variables: GenericVariables,
  tokensParsed: TokensParsed
) {
  merge(
    theme,
    themeName,
    variables,
    (key) => findVariableToken(tokensParsed, key),
    getAuthoredThemeScheme,
    createVariable,
    warnOnce
  )
}
