interface MaterialTextMetrics {
  previewTextSp?(size: number): number
  choiceInkOffset?(
    text: string,
    metrics: {
      size: number
      family: string
      weight: string
      lineHeight: number
      maxFontSizeMultiplier: number
    }
  ): number
  extendLineSp?(height: number, extra: number): number
}

export function createMaterialTextMetrics(read: () => MaterialTextMetrics | undefined) {
  /** Resolve a minimum reading preview for a TypographyProvider at scale 1.
   * Android converts the size and line height separately. Preserve any
   * larger native text preference and leave scaling enabled on the text.
   */
  function getMaterialTextPreview(
    role: { size: number; leading: number },
    minimumScale: number
  ) {
    const host = read()
    if (!host?.previewTextSp || !Number.isFinite(minimumScale) || minimumScale <= 0)
      return
    const requested = role.size * minimumScale
    const font: number = host.previewTextSp(requested)
    const line: number = host.previewTextSp(requested * role.leading)
    if (!Number.isFinite(font) || !Number.isFinite(line) || font <= 0 || line <= 0) return
    const size = Math.max(role.size, font)
    return { ...role, size, leading: Math.max(role.size * role.leading, line) / size }
  }

  /** Redistribute an inset choice’s vertical padding for high-contrast ink.
   * The text advance, wrapping width and total inset stay unchanged.
   */
  function getMaterialChoiceInsets(
    text: string,
    role: {
      size: number
      family: string
      weight: string
      lineHeight: number
      maxFontSizeMultiplier: number
      style: { padding?: number }
    }
  ):
    | {
        paddingTop: number
        paddingBottom: number
        marginTop?: number
        marginBottom?: number
        lineHeight?: number
      }
    | undefined {
    const inset = role.style.padding
    const host = read()
    if (!inset || !text || !host?.choiceInkOffset) return
    const { size, family, weight, lineHeight, maxFontSizeMultiplier } = role
    const offset: number = host.choiceInkOffset(text, {
      size,
      family,
      weight,
      lineHeight,
      maxFontSizeMultiplier,
    })
    if (!Number.isFinite(offset) || !offset) return
    const shift = Math.min(inset, Math.max(-inset, offset))
    const padding = { paddingTop: inset + shift, paddingBottom: inset - shift }
    // A descender can reach Android's line clip even with room in the
    // outer padding. Extend the line symmetrically and take those pixels
    // out of its margins. Wrapped text keeps the extra interline space.
    if (shift < 0 && !maxFontSizeMultiplier && host.extendLineSp) {
      const expanded: number = host.extendLineSp(lineHeight, -2 * shift)
      if (Number.isFinite(expanded) && expanded > lineHeight) {
        return {
          ...padding,
          marginTop: -inset + shift,
          marginBottom: -inset + shift,
          lineHeight: expanded,
        }
      }
    }
    return padding
  }

  return { getMaterialTextPreview, getMaterialChoiceInsets }
}
