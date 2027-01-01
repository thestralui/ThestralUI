import type { chartModel } from './chart.model'

export type Series = ReturnType<typeof chartModel>

export function project(
  { points, low, high }: Series,
  width: number,
  height: number,
  rtl: boolean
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
    return 6 + ratio * (height - 12)
  }
  const baseline = y(Math.min(high, Math.max(low, 0)))
  const vertices = points.map(({ value }, i) => `${x(i)},${y(value)}`).join(' ')
  const nearest = (offset: number) => {
    const index = Math.min(count - 1, Math.max(0, Math.floor(offset / slot)))
    return rtl ? count - index - 1 : index
  }
  return { x, y, bar, slot, baseline, vertices, nearest }
}
