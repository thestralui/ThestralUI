type Insets = Partial<Record<'left' | 'right' | 'top' | 'bottom', number>>
type HitSlop = number | Insets | null | undefined

export function insetFor(nativeTargetSize: number, dimension: unknown, density?: number) {
  // An unmeasured or collapsed row could otherwise claim its neighbor's center.
  if (typeof dimension !== 'number' || dimension <= 0) return 0
  const inset = Math.max(0, (nativeTargetSize - dimension) / 2)
  if (!density) return inset

  // Android converts dp to float pixels, then truncates hit insets to integers.
  // Aim inside the required pixel when that conversion would lose an edge.
  const pixels = Math.ceil(inset * density)
  return Math.fround(Math.fround(inset) * density) < pixels
    ? (pixels + 0.5) / density
    : inset
}

export function mergeHitSlop(first: HitSlop, second: HitSlop) {
  function edge(side: keyof Insets) {
    return Math.max(
      typeof first === 'number' ? first : (first?.[side] ?? 0),
      typeof second === 'number' ? second : (second?.[side] ?? 0)
    )
  }

  return {
    left: edge('left'),
    right: edge('right'),
    top: edge('top'),
    bottom: edge('bottom'),
  }
}

export function adjustedHitSlop(
  x: number,
  y: number,
  adjacent: 'row' | 'column' | undefined,
  gap: number,
  requested: HitSlop
) {
  // Adjacent controls can each claim half the available gutter. At
  // zero spacing only the perpendicular axis can expand automatically.
  const halfGap = Math.max(0, gap / 2)
  const horizontal = adjacent === 'row' ? Math.min(x, halfGap) : x
  const vertical = adjacent === 'column' ? Math.min(y, halfGap) : y
  return mergeHitSlop(
    { left: horizontal, right: horizontal, top: vertical, bottom: vertical },
    requested
  )
}

// Density compensation is applied to nested Android targets only. Keep the
// platform decision with the caller so all arithmetic remains deterministic.
export function controlMetrics(isAndroid: boolean) {
  /** The smallest interactive side, independent of the painted control face. */
  const minimumControlSize = isAndroid ? 48 : 44

  // A compact face paints its border inside. Reserve the stroke itself and
  // one more stroke of clear material when Android enlarges the label.
  function compactOutlineInset(stroke: number) {
    return stroke * 2
  }

  // Android's reader needs room for its outline and a gap outside the face.
  const readerOutline = 4
  const readerGap = 2
  const compactMenuTitleInset = readerOutline + readerGap

  // Fabric rounds nested origins and viewport edges independently. At a
  // fractional Android density a nominal 48 dp target can lose a physical pixel.
  function nestedControlInset(density: number) {
    const pixel = 1 / density
    return isAndroid && !Number.isInteger(density) && Number.isFinite(pixel) && pixel > 0
      ? pixel
      : 0
  }

  /** Minimum side for a nested hit target, in logical units at this display density. */
  function minimumNestedControlSize(
    density: number,
    host: 'control' | 'list-cell' = 'control'
  ) {
    const size = minimumControlSize + nestedControlInset(density)
    // A virtualized cell and its separator can each round independently of the
    // mirrored viewport. Keep the cell minimum on a whole layout unit.
    return host === 'list-cell' ? Math.ceil(size) : size
  }

  /** Use this inset for text padding and its negative margin. Android floors
   * native text padding but rounds the frame, which can move RTL text twice. */
  function getMaterialTextFocusInset(size: number, density: number) {
    if (!isAndroid || !(density > 0) || !(size > 0)) return size
    const pixels = Math.ceil(size * density)
    const inset = pixels / density
    if (!Number.isFinite(inset)) return size
    // Yoga uses floats. At densities such as 410 dpi the division can land
    // just below the pixel boundary, so advance one float step if needed.
    return Math.fround(Math.fround(inset) * density) < pixels
      ? inset * (1 + 2 ** -23)
      : inset
  }

  return {
    minimumControlSize,
    compactOutlineInset,
    compactMenuTitleInset,
    nestedControlInset,
    minimumNestedControlSize,
    getMaterialTextFocusInset,
  }
}
