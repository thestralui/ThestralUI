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
