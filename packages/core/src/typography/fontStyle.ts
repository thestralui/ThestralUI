type FontValues = Readonly<Record<string, unknown>>
type FontSections = {
  size: FontValues
  lineHeight?: FontValues
  weight?: FontValues
  letterSpacing?: FontValues
  transform?: FontValues
  style?: FontValues
  color?: FontValues
}

export function fontStyleForSize(
  sizeTokenIn: number | string | true,
  font: FontSections | undefined,
  fontFamily: unknown
) {
  if (!font) {
    return {
      fontSize: sizeTokenIn,
    }
  }

  // A raw numeric size (e.g. `fontSize={32}`) is not a token key, so the
  // `font.size` / `font.lineHeight` maps have no entry for it and every lookup
  // below returns undefined. Treat the number as a literal fontSize and leave
  // lineHeight unset, otherwise a stale default token lineHeight survives and
  // clips glyph tops on iOS (see #4028). We don't scale the lineHeight here,
  // leaving it to the platform default for the given font size.
  if (typeof sizeTokenIn === 'number') {
    return {
      fontSize: sizeTokenIn,
      fontFamily,
    }
  }

  const sizeToken =
    sizeTokenIn === true
      ? 'sm' in font.size
        ? 'sm'
        : '4'
      : String(sizeTokenIn).replace(/^\$/, '')

  // size related, treat them as overrides
  const fontSize = font.size[sizeToken]
  const lineHeight = font.lineHeight?.[sizeToken]
  const fontWeight = font.weight?.[sizeToken]
  const letterSpacing = font.letterSpacing?.[sizeToken]
  const textTransform = font.transform?.[sizeToken]
  const fontStyle = font.style?.[sizeToken]
  const color = font.color?.[sizeToken]

  return {
    color,
    fontFamily,
    fontSize,
    fontStyle,
    fontWeight,
    letterSpacing,
    lineHeight,
    textTransform,
  }
}
