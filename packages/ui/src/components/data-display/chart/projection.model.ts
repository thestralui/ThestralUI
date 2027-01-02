import { numberFormat } from '../../../runtime/numberFormat.model'
import { chartModel, type ChartProps } from './chart.model'

export type Series = ReturnType<typeof chartModel>

// Keep a shared unit or currency when the supplied descriptions agree.
// Arbitrary per-point explanations belong only in the tooltip and data table.
function axisUnit(points: Series['points']) {
  let pair: [string, string] | undefined
  let negative: string | undefined
  for (const { value, valueLabel } of points) {
    if (!value) continue
    const sign = valueLabel.match(/^[\u061C\u200E\u200F]?[−-]/u)?.[0]
    if (value < 0 && sign) negative ??= sign
    const match =
      /^([^\p{Nd}]*?)[\p{Nd}](?:[.,\u066C\u066B\u202F\u00A0 ]?[\p{Nd}])*([^\p{Nd}]*)$/u.exec(
        valueLabel.slice(sign?.length ?? 0)
      )
    if (!match) return
    const before = match[1]!
    const after = match[2]!
    if (pair && (pair[0] !== before || pair[1] !== after)) return
    pair = [before, after]
  }
  if (pair) return { prefix: pair[0], suffix: pair[1], negative }
}

export function chartSeries(props: ChartProps): Series {
  const model = chartModel(props)
  const target = model.high / 3 - model.low / 3
  const magnitude = 10 ** Math.floor(Math.log10(target))
  const unit = [1, 2, 5, 10].find((n) => n * magnitude >= target)
  const step = (unit ?? 10) * magnitude
  const first = Math.floor(model.low / step)
  const last = Math.ceil(model.high / step)
  if (
    !Number.isFinite(first * step) ||
    !Number.isFinite(last * step) ||
    !Number.isSafeInteger(first) ||
    !Number.isSafeInteger(last) ||
    first >= last
  )
    return model
  const unitLabel = axisUnit(model.points)
  const formatter = numberFormat({ maximumSignificantDigits: 6 }, props.locale)
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => {
    const value = (first + i) * step
    // Preserve the sign supplied with the data, including any directional mark.
    // Plain numbers use the locale's own sign and digit order.
    let label = formatter.format(value)
    if (unitLabel && value !== 0) {
      const { negative, prefix, suffix } = unitLabel
      label =
        value < 0 && negative
          ? negative + prefix + formatter.format(-value) + suffix
          : label.replace(/\p{Nd}/u, (digit) => prefix + digit) + suffix
    }
    return { value, label }
  })
  return { ...model, low: first * step, high: last * step, ticks }
}

// The two corners touching the zero line stay square, even for negative bars.
export function barPath(x: number, y: number, width: number, baseline: number) {
  const radius = Math.min(5, width / 2, Math.abs(y - baseline))
  const edge = y + Math.sign(baseline - y) * radius
  const left = x - width / 2
  const right = x + width / 2
  return `M${left} ${baseline}V${edge}Q${left} ${y} ${left + radius} ${y}H${right - radius}Q${right} ${y} ${right} ${edge}V${baseline}Z`
}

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
