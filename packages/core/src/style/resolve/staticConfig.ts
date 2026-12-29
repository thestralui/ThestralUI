type Style = Record<string, unknown>

export function partitionStaticStyles<Variants extends Style, Piece>(
  authored: {
    variants?: Variants
    baseStyle?: Style
    passthroughClassName?: string
  },
  staticConfig: {
    defaultProps?: Style
    contextProps?: readonly string[]
    context?: { propKeys?: readonly string[] }
    inlineProps?: ReadonlySet<string>
    disableBaseStylePiece?: boolean
    variantStyleResolver?: unknown
  },
  conf: { shorthands: Readonly<Record<string, string | undefined>> },
  validStyles: Readonly<Record<string, boolean>>,
  makePiece: (style: Style, layer: 'base') => Piece
) {
  const variants = authored.variants
  const authoredBaseStyle = authored.baseStyle
  const authoredDefaultProps = staticConfig.defaultProps
  const keys = staticConfig.contextProps || staticConfig.context?.propKeys
  const styledContextKeys = keys ? new Set(keys) : null
  let baseStyle: Style | undefined
  let baseVariantProps: Style | undefined
  let defaultProps: Style | undefined
  if (authoredDefaultProps) {
    for (const key in authoredDefaultProps) {
      const isVariant = Boolean(variants?.[key])
      const isStyle =
        key !== 'transition' && (key in validStyles || key in conf.shorthands)
      if ((isStyle && !isVariant) || (isVariant && !authoredBaseStyle)) {
        ;(baseStyle ||= {})[key] = authoredDefaultProps[key]
      }
      if (
        isVariant ||
        !isStyle ||
        staticConfig.inlineProps?.has(key) ||
        styledContextKeys?.has(key)
      ) {
        ;(defaultProps ||= {})[key] = authoredDefaultProps[key]
      }
      if (isVariant) {
        ;(baseVariantProps ||= {})[key] = authoredDefaultProps[key]
      }
    }
    if (authoredBaseStyle) {
      Object.assign((baseStyle ||= {}), authoredBaseStyle)
      if (baseVariantProps) {
        for (const key in baseVariantProps) {
          delete baseStyle[key]
          baseStyle[key] = baseVariantProps[key]
        }
      }
    }
  }
  const resolvedBaseStyle = baseStyle || authoredBaseStyle
  let baseStylePiece: Piece | undefined
  let baseStylePieces: Record<string, Piece> | undefined
  if (resolvedBaseStyle && !staticConfig.disableBaseStylePiece) {
    let directBaseStyle: Style | undefined
    const flushDirectBaseStyle = () => {
      if (!directBaseStyle) return
      const piece = makePiece(directBaseStyle, 'base')
      baseStylePiece ||= piece
      baseStylePieces ||= {}
      for (const key in directBaseStyle) {
        baseStylePieces[key] = piece
      }
      directBaseStyle = undefined
    }
    for (const key in resolvedBaseStyle) {
      const expanded = conf.shorthands[key] || key
      if (
        key !== 'transition' &&
        !variants?.[key] &&
        !staticConfig.inlineProps?.has(expanded) &&
        expanded in validStyles
      ) {
        ;(directBaseStyle ||= {})[key] = resolvedBaseStyle[key]
      } else {
        // A default variant between direct declarations must run at that exact
        // authored position. Keeping separate contiguous pieces preserves the
        // base layer's ordinary last-write order while still precompiling it.
        flushDirectBaseStyle()
      }
    }
    flushDirectBaseStyle()
  }
  return {
    baseStyle: resolvedBaseStyle,
    baseVariantProps,
    baseStylePiece,
    baseStylePieces,
    defaultProps,
    styledContextKeys,
    variants,
    variantStyleResolver: staticConfig.variantStyleResolver,
    passthroughClassName: authored.passthroughClassName,
  }
}
