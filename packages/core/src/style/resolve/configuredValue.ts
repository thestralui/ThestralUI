import { qualifiedToken } from './variableValue'
import type { Variable } from '../config/schema'
export function lookupReference(
  name: string,
  property: string,
  tokens: Readonly<Record<string, Readonly<Record<string, Variable>> | undefined>>,
  fonts: Record<string, any>,
  fontFamily: string | undefined,
  defaultFontToken: string,
  theme: Record<string, any> | undefined,
  themes: Record<string, Record<string, any>>,
  themeName: string | undefined,
  tokenCategory: (property: string) => string | undefined
) {
  let lookupName = name.charCodeAt(0) === 36 ? name.slice(1) : name
  let value: any
  let fromTheme = false
  const explicit = qualifiedToken(tokens, lookupName)
  if (explicit) {
    // Explicit scale references also occur inside gradients and shadows.
    // Keep the recipe's property from changing their category.
    value = explicit
  } else if (property === 'fontFamily') {
    value = fonts[lookupName]?.family
  } else {
    const fontKey =
      property === 'fontSize'
        ? 'size'
        : property === 'fontWeight'
          ? 'weight'
          : property === 'lineHeight' || property === 'letterSpacing'
            ? property
            : ''
    if (fontKey) {
      const font = fonts[fontFamily || defaultFontToken] || fonts[defaultFontToken]
      value = font?.[fontKey]?.[lookupName]
    } else {
      const category = tokenCategory(property)
      const dot = lookupName.indexOf('.')
      if (dot !== -1) {
        const prefix = lookupName.slice(0, dot)
        if (!category || prefix === category || prefix === 'color') {
          lookupName = lookupName.slice(dot + 1)
        }
      }
      value = category ? tokens[category]?.[lookupName] : undefined
      if (!value) {
        const first = lookupName.charCodeAt(0)
        if (
          category ||
          !((first >= 48 && first <= 57) || first === 43 || first === 45 || first === 46)
        ) {
          value = theme?.[lookupName] || themes?.[themeName || '']?.[lookupName]
          fromTheme = !!value
          if (!value && !category) {
            value = tokens.space?.[lookupName] || tokens.color?.[lookupName]
          }
        }
      }
    }
  }

  return { value, fromTheme, lookupName }
}
