type ViewStyle = Partial<Record<(typeof radiusKeys)[number], number | string>> & {
  width?: unknown
  height?: unknown
}
export type Bounds = { width: number; height: number }

function isDashedOrDotted(value: unknown) {
  return value === 'dotted' || value === 'dashed'
}

export function hasNativeRadiusDrawing(style: Record<string, unknown>) {
  return (
    style.overflow === 'hidden' ||
    style.overflow === 'scroll' ||
    isDashedOrDotted(style.borderStyle) ||
    isDashedOrDotted(style.outlineStyle)
  )
}

export function needsNativeRadiusLayout(style: ViewStyle | null | undefined) {
  return (
    !!style &&
    hasNativeRadiusDrawing(style as Record<string, unknown>) &&
    radiusKeys.some((key) => typeof style[key] === 'number' && style[key] > 0)
  )
}

export function nativeCorners(style: ViewStyle, rtl: boolean) {
  const radius = style.borderRadius ?? 0
  const startTop = style.borderTopStartRadius ?? style.borderStartStartRadius
  const endTop = style.borderTopEndRadius ?? style.borderStartEndRadius
  const startBase = style.borderBottomStartRadius ?? style.borderEndStartRadius
  const endBase = style.borderBottomEndRadius ?? style.borderEndEndRadius
  return {
    borderTopLeftRadius: style.borderTopLeftRadius ?? (rtl ? endTop : startTop) ?? radius,
    borderTopRightRadius:
      style.borderTopRightRadius ?? (rtl ? startTop : endTop) ?? radius,
    borderBottomLeftRadius:
      style.borderBottomLeftRadius ?? (rtl ? endBase : startBase) ?? radius,
    borderBottomRightRadius:
      style.borderBottomRightRadius ?? (rtl ? startBase : endBase) ?? radius,
  }
}

export function cornerExtents({
  borderTopLeftRadius: tl,
  borderTopRightRadius: tr,
  borderBottomLeftRadius: bl,
  borderBottomRightRadius: br,
}: ReturnType<typeof nativeCorners>): Bounds | undefined {
  if (
    typeof tl === 'number' &&
    typeof tr === 'number' &&
    typeof bl === 'number' &&
    typeof br === 'number' &&
    (tl || tr || bl || br)
  ) {
    return { width: Math.max(tl + tr, bl + br), height: Math.max(tl + bl, tr + br) }
  }
}

// CSS reduces all four corners by the tightest edge's factor.
export function scaleToFit(extents: Bounds, width: number, height: number) {
  return Math.min(
    1,
    extents.width > 0 ? width / extents.width : 1,
    extents.height > 0 ? height / extents.height : 1
  )
}

export function resolveNativeRadii<Style extends ViewStyle>(
  style: Style,
  bounds: Bounds | undefined,
  rtl: boolean
) {
  const corners = nativeCorners(style, rtl)
  const extents = cornerExtents(corners)
  const scale = extents
    ? scaleToFit(
        extents,
        bounds?.width ?? (typeof style.width === 'number' ? style.width : 0),
        bounds?.height ?? (typeof style.height === 'number' ? style.height : 0)
      )
    : 1
  const frame = { ...style }
  for (const key of radiusKeys) delete frame[key]
  for (const key of physicalKeys) {
    const radius = corners[key]
    if (typeof radius === 'number') corners[key] = radius * scale
  }
  const radius = corners.borderTopLeftRadius
  return {
    frame,
    needsBounds: !!extents,
    needsRefit: (width: number, height: number) =>
      !!extents && scaleToFit(extents, width, height) !== scale,
    corners: {
      ...(physicalKeys.every((key) => corners[key] === radius) && {
        borderRadius: radius,
      }),
      ...corners,
    },
  }
}

const physicalKeys = [
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
] as const

export const radiusKeys = [
  'borderRadius',
  ...physicalKeys,
  'borderTopStartRadius',
  'borderTopEndRadius',
  'borderBottomStartRadius',
  'borderBottomEndRadius',
  'borderStartStartRadius',
  'borderStartEndRadius',
  'borderEndStartRadius',
  'borderEndEndRadius',
] as const
