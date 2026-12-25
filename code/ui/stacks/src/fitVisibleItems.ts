function measured(value: number | undefined): value is number {
  return !!value && value > 0 && Number.isFinite(value)
}

// Decimal layout values can land one representable number either side of
// an exact fit. Account for arithmetic roundoff in the units of the row.
function overflows(required: number, available: number) {
  return required - available > Number.EPSILON * required
}

/**
 * Fit whole cells at the reading edge without shrinking any target or changing
 * scroll behavior. Add `extra` to each of the first `count` natural sizes.
 * A number describes a repeating size. For measured items, leave unknown
 * sizes undefined until layout. An underfilled finite list keeps its spacing.
 */
export function fitVisibleItems(
  viewport: number,
  minimum: number | readonly (number | undefined)[],
  gap = 0
): { count: number; extra: number } {
  const empty = { count: 0, extra: 0 }
  if (!measured(viewport) || !Number.isFinite(gap) || gap < 0) return empty

  if (typeof minimum === 'number') {
    if (!measured(minimum)) return empty
    const quotient = (viewport + gap) / (minimum + gap)
    const count = Math.floor(quotient + Number.EPSILON * quotient)
    return count > 0
      ? { count, extra: Math.max(0, (viewport - (count - 1) * gap) / count - minimum) }
      : empty
  }

  // Carry the lost low bits into the next addition. A long row can
  // accumulate more than one rounding error even with uniform sizes.
  let used = 0
  let correction = 0
  for (let index = 0; index < minimum.length; index++) {
    const size = minimum[index]
    if (!measured(size)) return empty
    const advance = size + (index ? gap : 0) - correction
    const next = used + advance
    correction = next - used - advance
    if (overflows(next, viewport)) {
      return index ? { count: index, extra: Math.max(0, viewport - used) / index } : empty
    }
    used = next
  }
  return { count: minimum.length, extra: 0 }
}

/**
 * Extra width to distribute at one end of a measured row when Android
 * reveals the first or last action flush with the viewport. Land halfway
 * into the gap so pixel rounding cannot expose the adjacent control.
 */
export function fitItemEdge(
  viewport: number,
  sizes: readonly (number | undefined)[],
  gap: number,
  edge: 'start' | 'end'
): number {
  if (gap < 0 || !sizes.every(measured)) return 0
  const { count, extra } = fitVisibleItems(
    viewport,
    edge === 'start' ? sizes : sizes.slice().reverse(),
    gap
  )
  const spare = count * extra
  return spare > gap ? spare - gap / 2 : 0
}

type TabPage = { width: number; offset: number; gapAfter?: number }

/** Partition a measured strip into whole groups. Only the first group uses
 * the outer inset. Later groups sit between two separators, so selecting a
 * neighbour never leaves an earlier label cut in half at the reading edge.
 * Offsets are logical in either writing direction. Keep freely scrolling
 * natural sizes until every label has a usable measurement. Supply the
 * Android pixel ratio to align full-page advances. Use gapAfter, when set,
 * for the rendered separator and for the recycler's cell extent.
 */
export function fitTabPages(
  viewport: number,
  minimum: readonly (number | undefined)[],
  gap: number,
  pixelRatio?: number
): TabPage[] | undefined {
  const available = viewport - 2 * gap
  if (!measured(available) || !Number.isFinite(gap) || gap < 0) return
  // A full-width first tab ends at the viewport edge. Every subsequent
  // advance subtracts a separator. A half-pixel advance can expose the
  // next tab when Fabric and Android round in opposite directions. Keep
  // the first inset and tab widths, adding less than one physical pixel
  // to each interior separator so every scroll command lands on a pixel.
  if (
    measured(pixelRatio) &&
    minimum.length > 2 &&
    Array.from(minimum).every(
      (size, index) =>
        measured(size) &&
        !overflows(size, available) &&
        (!index || overflows((minimum[index - 1] ?? 0) + gap + size, available))
    )
  ) {
    const extra = ((gap * pixelRatio) % 1) / pixelRatio
    if (extra > 0) {
      const firstPixels = Math.round(viewport * pixelRatio)
      const stepPixels = firstPixels - Math.floor(gap * pixelRatio)
      return minimum.map((_, i) => ({
        width: available,
        offset: i === 0 ? 0 : (firstPixels + (i - 1) * stepPixels) / pixelRatio,
        ...(i > 0 && i + 1 < minimum.length && { gapAfter: gap + extra }),
      }))
    }
  }
  const cells: TabPage[] = []
  let first = 0
  let used = 0
  let correction = 0
  let offset = 0
  const finish = () => {
    const extra = Math.max(0, available - used) / (cells.length - first)
    for (let i = first; i < cells.length; i++) {
      cells[i].width += extra
      cells[i].offset = offset
    }
    first = cells.length
    used = 0
    correction = 0
    offset += offset === 0 ? viewport : viewport - gap
  }
  for (const size of minimum) {
    if (!measured(size) || overflows(size, available)) return
    let advance = size + (used ? gap : 0) - correction
    if (used && overflows(used + advance, available)) {
      finish()
      advance = size
    }
    cells.push({ width: size, offset })
    const next = used + advance
    correction = next - used - advance
    used = next
  }
  if (first === 0) return
  // At the end, retain as many previous tabs as fit at their existing widths.
  // A short last label should not span a tablet by itself.
  for (let i = first - 1; i >= 0; i--) {
    const advance = cells[i].width + gap
    const corrected = advance - correction
    const next = used + corrected
    if (overflows(next, available)) break
    correction = next - used - corrected
    used = next
    offset -= advance
  }
  finish()
  return cells
}
