import { useCallback, useMemo, useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../runtime/environment'
import type { ActiveItem } from './active-item'

type Layout = { nativeEvent: { layout: { width: number; height: number } } }
type Scroll = { nativeEvent: { contentOffset: { y: number } } }
type Scroller = { scrollTo(options: { y: number; animated: boolean }): void }

function at(offsets: number[], y: number) {
  let low = 0
  let high = offsets.length - 1
  while (low < high) {
    const mid = (low + high) >>> 1
    if (offsets[mid + 1] > y) high = mid
    else low = mid + 1
  }
  return low
}

/** Mount a viewport of overscan on either side and retain the focus owner.
 * Render each gap before its row and the tail after the last row. */
export function useListWindow(
  items: readonly ActiveItem[],
  active: number,
  estimate = 48,
  maxHeight = 288
) {
  const scroll = useRef<Scroller | null>(null)
  const [viewport, setViewport] = useState({ width: 0, height: maxHeight })
  const [offset, setOffset] = useState(0)
  const width = viewport.width
  const [measurements, measure] = useState(() => ({
    width,
    estimate,
    items,
    heights: new Map<string, number>(),
  }))
  const heights =
    measurements.items === items &&
    measurements.width === width &&
    measurements.estimate === estimate
      ? measurements.heights
      : undefined
  const offsets = useMemo(() => {
    const offsets = [0]
    for (const item of items)
      offsets.push(offsets[offsets.length - 1] + (heights?.get(item.id) ?? estimate))
    return offsets
  }, [items, heights, estimate])
  const total = offsets[items.length]
  const height = Math.min(maxHeight, viewport.height || maxHeight)
  const y = Math.min(offset, Math.max(0, total - height))
  const start = at(offsets, y - height)
  const end = Math.min(items.length, at(offsets, y + height * 2) + 1)
  const indices = Array.from({ length: end - start }, (_, i) => i + start)
  if (active >= 0 && active < start) indices.unshift(active)
  if (active >= end && active < items.length) indices.push(active)
  const top = offsets[active]
  const bottom = offsets[active + 1]
  const current = useRef(y)
  // A popup may unmount its scroll host while the editor retains the cursor.
  const attach = useCallback((node: Scroller | null) => {
    scroll.current = node
    if (node && current.current > 0)
      node.scrollTo({ y: current.current, animated: false })
  }, [])
  useIsomorphicLayoutEffect(() => {
    if (top === undefined) return
    const from = current.current
    const next =
      top < from ? top : bottom > from + height ? Math.max(top, bottom - height) : from
    if (next !== from) {
      current.current = next
      setOffset(next)
      scroll.current?.scrollTo({ y: next, animated: false })
    }
  }, [top, bottom, height, active, items[active]?.id])
  let last = 0
  const rows = indices.map((index) => {
    const gap = offsets[index] - last
    last = offsets[index + 1]
    const id = items[index].id
    return {
      index,
      gap,
      onLayout({ nativeEvent: { layout } }: Layout) {
        if (layout.height <= 0 || (heights?.get(id) ?? estimate) === layout.height) return
        measure((previous) => {
          const same =
            previous.items === items &&
            previous.width === width &&
            previous.estimate === estimate
          if (same && previous.heights.get(id) === layout.height) return previous
          const heights = new Map(same ? previous.heights : undefined)
          heights.set(id, layout.height)
          return { width, estimate, items, heights }
        })
      },
    }
  })
  return {
    rows,
    tail: total - last,
    lastVisible: Math.min(items.length - 1, at(offsets, y + height - 1)),
    scrollProps: {
      ref: attach,
      maxHeight,
      scrollEventThrottle: 16,
      keyboardShouldPersistTaps: 'handled' as const,
      onLayout({
        nativeEvent: {
          layout: { width, height },
        },
      }: Layout) {
        setViewport((old) =>
          old.width === width && old.height === height ? old : { width, height }
        )
      },
      onScroll({
        nativeEvent: {
          contentOffset: { y },
        },
      }: Scroll) {
        current.current = Math.max(0, y)
        setOffset(current.current)
      },
    },
  }
}
