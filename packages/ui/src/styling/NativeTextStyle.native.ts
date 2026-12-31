import { createContext, use } from 'react'
import type { NativeTextDefaults } from './NativeTextStyle'
import { getThemeProviderScope, getThemeStateContext } from './theme/useThemeState'

export const NativeTextStyleContext = createContext<NativeTextDefaults | null>(null)

// Inline runs inherit the enclosing text's font and color, even when the
// compiler would otherwise bind the skin's default foreground.
const inlineText: NativeTextDefaults = { inline: true, style: {}, render: () => null }

export function useNativeTextStyle(ancestor?: React.Context<boolean>, enabled = true) {
  if (!enabled) return null
  const defaults = use(NativeTextStyleContext)
  if (!defaults) return null
  if (ancestor && use(ancestor)) return inlineText
  const scope = getThemeProviderScope(use(getThemeStateContext()))
  const theme = scope?.current
  if (scope?.layer || (theme && theme.name !== theme.scheme)) return null
  return defaults
}
