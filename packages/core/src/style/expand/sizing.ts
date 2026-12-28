import type { SizeRecipe } from '../config/schema'
/** a rung resolved: token keys stay keys, geometry is px */
export type ResolvedSizing = {
  /** the rung that rendered (degrades to the default in production) */
  name: string
  fontSize: string
  lineHeight: string
  paddingInline: string
  paddingBlock: string
  gap: string
  radius: string
  /** text line box plus vertical padding, before any border */
  height: number
  /** icon px for the rung */
  icon: number
  /** the square controls: checkbox box, radio circle, switch track height */
  square: number
}

const toPx = (value: unknown): number =>
  typeof value === 'number' ? value : Number.parseFloat(value as string)

export function resolveRung(
  name: string,
  rung: SizeRecipe,
  read: () => {
    font?: { size?: Record<string, unknown>; lineHeight?: Record<string, unknown> }
    tokens?: { space?: Record<string, unknown> }
  },
  getVariableValue: (value: unknown) => unknown,
  warn?: (message: string) => void
): ResolvedSizing | undefined {
  const keys = {
    fontSize: rung.fontSize,
    lineHeight: rung.fontSize,
    paddingInline: rung.paddingInline,
    paddingBlock: rung.paddingBlock,
    gap: rung.gap,
    radius: rung.radius,
  }
  // an explicit rung geometry wins over derivation (v5 pins its heights)
  if (rung.px) {
    return {
      name,
      ...keys,
      height: rung.px.height,
      icon: rung.px.icon,
      square: rung.px.square,
    }
  }

  const { font, tokens } = read()
  const px = {
    fontSize: toPx(getVariableValue(font?.size?.[rung.fontSize])),
    control: toPx(getVariableValue(font?.size?.[rung.controlFontSize])),
    lineHeight: toPx(getVariableValue(font?.lineHeight?.[rung.fontSize])),
    paddingBlock: toPx(getVariableValue(tokens?.space?.[rung.paddingBlock])),
  }
  if (!Object.values(px).every(Number.isFinite)) {
    if (warn) {
      warn(
        `[thestralui] size "${name}" references a missing token (fontSize "${rung.fontSize}", controlFontSize "${rung.controlFontSize}", paddingBlock "${rung.paddingBlock}"); resolving to no styles`
      )
    }
    return undefined
  }

  return {
    name,
    ...keys,
    height: px.lineHeight + px.paddingBlock * 2,
    icon: Math.ceil(px.fontSize / 4) * 4,
    square: Math.round(px.control * 1.4),
  }
}
