import { getVariableValue } from '../../../styling/createVariable'
import { resolveTextMetrics } from '../../../styling/typography/nativeTextMetrics'

// Structural-only defaults for the unstyled Input behavior primitive.
// Sizing (padding, font, radius) lives in the thestralui skin
// (input.skin.tsx), which owns a size table per
// size. Theme decoration (palette, border, background, font family, hover/focus
// color styling) lives there too. The behavior primitive keeps tab focusability
// and the flex-overflow fix.
const defaultStyles = {
  tabIndex: 0,

  // this fixes a flex bug where it overflows container
  minWidth: 0,
} as const

export const textAreaDefaults = {
  displayName: 'TextArea',
  height: 'auto',
  ...defaultStyles,
  rows: 3,
} as const

// Textarea height from `rows`: lines times the font's line height for the
// explicit fontSize/lineHeight when given, else the font's default size.
export const resolveTextAreaSize = (
  props: Record<string, any>,
  env: {
    font?: { size: Record<string, any>; lineHeight?: Record<string, any> }
    fonts: Record<string, { size: Record<string, any>; lineHeight?: Record<string, any> }>
  },
  fontScale: number
) => {
  if (
    props.multiline === false ||
    props.secureTextEntry ||
    props.type?.toLowerCase() === 'password'
  )
    return
  const token = (value: unknown) =>
    typeof value === 'string' ? value.replace(/^\$/, '') : undefined
  const font = env.fonts[token(props.fontFamily) ?? ''] ?? env.font
  const defaultKey = font && 'sm' in font.size ? 'sm' : '4'
  const fontSize = props.fontSize ?? defaultKey
  const sizeKey = token(fontSize) ?? ''
  const configuredSize = font?.size[sizeKey]
  const size = Number.parseFloat(String(getVariableValue(configuredSize ?? fontSize)))
  const leadingKey = token(props.lineHeight)
  const configuredLeading =
    props.lineHeight == null
      ? (font?.lineHeight?.[sizeKey] ??
        (props.fontSize == null ? font?.lineHeight?.[defaultKey] : undefined))
      : leadingKey
        ? font?.lineHeight?.[leadingKey]
        : undefined
  const metrics: Record<string, unknown> = { fontSize: size }
  const leading = getVariableValue(configuredLeading ?? props.lineHeight)
  if (configuredLeading != null && typeof leading === 'number') {
    resolveTextMetrics(metrics, leading + 'px')
  } else if (
    typeof leading === 'string' &&
    /^(?:\d+\.?\d*|\.\d+)(?:em|%)$/.test(leading)
  ) {
    resolveTextMetrics(
      metrics,
      Number.parseFloat(leading) / (leading.endsWith('%') ? 100 : 1)
    )
  } else {
    // A literal size outside the type scale uses the font's default leading ratio.
    const fallbackSize = Number.parseFloat(
      String(getVariableValue(font?.size[defaultKey]))
    )
    const fallbackHeight = Number.parseFloat(
      String(getVariableValue(font?.lineHeight?.[defaultKey]))
    )
    resolveTextMetrics(
      metrics,
      leading ?? (fallbackSize > 0 ? fallbackHeight / fallbackSize : undefined)
    )
  }
  const lines = props.rows ?? props.numberOfLines
  const length = (raw: unknown) => {
    const value = getVariableValue(raw)
    if (typeof value === 'number') return value
    if (typeof value === 'string' && /^\d+(?:\.\d+)?px$/.test(value))
      return Number.parseFloat(value)
    return 0
  }
  const block =
    props.paddingBlock ?? props.paddingVertical ?? props.py ?? props.padding ?? props.p
  const border = props.borderBlockWidth ?? props.borderWidth ?? props.bw
  const insets =
    length(props.paddingTop ?? props.paddingBlockStart ?? props.pt ?? block) +
    length(props.paddingBottom ?? props.paddingBlockEnd ?? props.pb ?? block) +
    length(props.borderTopWidth ?? props.borderBlockStartWidth ?? props.btw ?? border) +
    length(props.borderBottomWidth ?? props.borderBlockEndWidth ?? props.bbw ?? border)

  // React Native scales the glyphs and line height but leaves the numeric
  // row budget and field padding in layout points.
  const scale =
    props.allowFontScaling === false || fontScale <= 1
      ? 1
      : props.maxFontSizeMultiplier >= 1
        ? Math.min(fontScale, props.maxFontSizeMultiplier)
        : fontScale
  const height =
    typeof lines === 'number' && typeof metrics.lineHeight === 'number'
      ? lines * metrics.lineHeight * scale + insets
      : undefined
  return {
    height,
  }
}

export const resolveMultilineInputSize = (
  props: Record<string, any>,
  env: Parameters<typeof resolveTextAreaSize>[1],
  fontScale: number
) => {
  if (!(props.rows > 1 || props.multiline || props.numberOfLines > 1)) return
  return resolveTextAreaSize(props, env, fontScale)
}
const INPUT_NAME = 'Input'

export const styledBody = [
  {
    name: INPUT_NAME,
    render: 'input',
    ...defaultStyles,
    variants: {
      disabled: {
        true: {},
      },
    } as const,
  },

  {
    isInput: true,
  },
] as const
