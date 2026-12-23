export type PageIndicatorProps = {
  /** Show only dots, preserving the full scrub and accessibility target. */
  compact?: boolean
  style?: import('react-native').StyleProp<import('react-native').ViewStyle>
  /** Shape of the selected mark on a compact Android track. Defaults to a dot. */
  androidActiveShape?: 'dot' | 'pill'
  count: number
  page: number
  onPageChange: (page: number) => void
  accessibilityLabel: string
  valueText?: string
  direction?: 'ltr' | 'rtl'
  testID?: string
}

// Keep a constant scrub surface around the narrower row. The pill and the
// two neighboring dots stay prominent as the visible window advances.
export const pageCellWidth = 16
export const pageMarkGap = 4
export const pageDotSize = 6

export function pillMarkers(visible: number, selected: number) {
  return Array.from({ length: visible }, (_, index) => {
    const distance = Math.abs(index - selected)
    return distance === 0 ? pageCellWidth : distance === 1 ? pageDotSize : 4
  })
}

export function pillSlot(marks: number[], x: number, width: number) {
  const extent = marks.reduce((sum, size) => sum + size + pageMarkGap, 0)
  let edge = (width - extent) / 2
  for (let i = 0; i < marks.length; i++) {
    edge += marks[i] + pageMarkGap
    if (x < edge) return i
  }
  return marks.length - 1
}

export function pageRange(count: number, page: number, limit = 5) {
  const total = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0
  const index = Number.isFinite(page)
    ? Math.max(0, Math.min(total - 1, Math.trunc(page)))
    : 0
  const visible = Math.min(limit, total)
  const start = Math.max(0, Math.min(total - visible, index - Math.floor(visible / 2)))
  return { total, index, visible, start }
}
