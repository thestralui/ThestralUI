import type { GenericSizing } from '../config/schema'
export function hasDynamicMarker(value: unknown, marker: symbol) {
  return (
    !!value &&
    (typeof value === 'function' || typeof value === 'object') &&
    marker in (value as object)
  )
}

export function dynamicEnvironment<Font, Tokens, Theme>(
  state: {
    fontFamily?: string
    props: Record<string, any>
    context?: { largeText?: boolean }
    theme: Theme
    conf: { tokensParsed: Tokens; sizing?: GenericSizing; defaultFontToken: string }
  },
  fonts: Record<string, Font>,
  defaultSizing: GenericSizing,
  getVariableValue: (value: unknown) => any,
  defaultFont: () => unknown,
  trackTextScale: () => void
) {
  const { props, conf, context, theme } = state
  const next = {
    get largeText() {
      trackTextScale()
      return !!context?.largeText
    },
    fonts,
    tokens: conf.tokensParsed,
    theme,
    sizing: { ...defaultSizing, ...conf.sizing },
    get fontFamily() {
      return (
        getVariableValue(state.fontFamily || props.fontFamily) ||
        props.fontFamily ||
        getVariableValue(defaultFont())
      )
    },
    get font() {
      const found = fonts[this.fontFamily as string]
      if (found) return found

      const className = props.className
      if (typeof className === 'string') {
        const name = /(?:^|\s)font_(\S+)/.exec(className)?.[1]
        if (name && fonts[name]) return fonts[name]
      }
      return fonts[conf.defaultFontToken]
    },
  }
  return next
}
