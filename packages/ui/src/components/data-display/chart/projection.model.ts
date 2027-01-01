import type { chartModel } from './chart.model'

export type Series = ReturnType<typeof chartModel>

export function project(
  { points, low, high }: Series,
  width: number,
  height: number,
  rtl: boolean,
  lineHeight: number
) {
  const count = points.length
  const slot = width / Math.max(1, count)
  const bar = Math.max(0.25, Math.min(42, slot * 0.64))
  const x = (i: number) => (rtl ? count - i - 0.5 : i + 0.5) * slot
  const span = high - low
  const y = (value: number) => {
    const ratio = Number.isFinite(span)
      ? (high - value) / span
      : (high / 2 - value / 2) / (high / 2 - low / 2)
    const inset = Math.min(height / 4, Math.max(6, lineHeight / 2))
    return inset + ratio * (height - 2 * inset)
  }
  const baseline = y(Math.min(high, Math.max(low, 0)))
  const vertices = points.map(({ value }, i) => `${x(i)},${y(value)}`).join(' ')
  const nearest = (offset: number) => {
    const index = Math.min(count - 1, Math.max(0, Math.floor(offset / slot)))
    return rtl ? count - index - 1 : index
  }
  // Reserve non-overlapping label boxes in data order. Keep the complete
  // label in the inspector and disclosure if it cannot fit on this axis.
  const labels: { index: number; left: number; width: number }[] = []
  let edge = 0
  for (const [index, point] of points.entries()) {
    const span = Math.max(slot, point.label.length * lineHeight * 0.6 + 8)
    const start = Math.max(0, Math.min(width - span, (index + 0.5) * slot - span / 2))
    if (span > width || start + 0.01 < edge) continue
    edge = start + span
    labels.push({ index, left: rtl ? width - edge : start, width: span })
  }
  return { x, y, bar, labels, baseline, vertices, nearest }
}
