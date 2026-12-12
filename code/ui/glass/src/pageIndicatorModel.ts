export type PageIndicatorProps = {
  /** Show only dots, preserving the full scrub and accessibility target. */
  compact?: boolean
  count: number
  page: number
  onPageChange: (page: number) => void
  accessibilityLabel: string
  valueText?: string
  direction?: 'ltr' | 'rtl'
  testID?: string
}

export function pageRange(count: number, page: number) {
  const total = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0
  const index = Number.isFinite(page)
    ? Math.max(0, Math.min(total - 1, Math.trunc(page)))
    : 0
  const visible = Math.min(5, total)
  const start = Math.max(0, Math.min(total - visible, index - Math.floor(visible / 2)))
  return { total, index, visible, start }
}
