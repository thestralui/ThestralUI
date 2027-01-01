import { numberFormat } from '../../../runtime/numberFormat.model'
export type ChartMark = 'bar' | 'line' | 'area' | 'point'

export type ChartDatum = {
  label: string
  value: number
  /** Localized description including units, for example “18 visits”. */
  valueLabel?: string
}

export type ChartProps = {
  label: string
  summary?: string
  xAxisLabel: string
  yAxisLabel: string
  mark: ChartMark
  data: readonly ChartDatum[]
  yAxisPosition?: 'leading' | 'trailing'
  domain?: readonly [number, number]
  color?: string
  height?: number
  direction?: 'ltr' | 'rtl'
  locale?: string
  testID?: string
}

export function chartModel({ data, domain, locale }: ChartProps) {
  const points = data.filter((point) => Number.isFinite(point.value))
  const validDomain = domain && domain.every(Number.isFinite) && domain[0] < domain[1]
  let low = validDomain ? domain[0] : 0
  let high = validDomain ? domain[1] : 0
  for (const { value } of points) {
    low = Math.min(low, value)
    high = Math.max(high, value)
  }
  if (low === high) high = low + 1
  const middle = low / 2 + high / 2
  const integers = points.every(({ value }) => Number.isInteger(value))
  const values = integers && !Number.isInteger(middle) ? [low, high] : [low, middle, high]
  const format = numberFormat({ maximumSignificantDigits: 6 }, locale)
  return {
    low,
    high,
    ticks: values.map((value) => ({ value, label: format.format(value) })),
    points: points.map(({ label, value, valueLabel }) => ({
      label,
      value,
      valueLabel: valueLabel ?? format.format(value),
    })),
  }
}

export function chartHeight(height?: number) {
  return height != null && Number.isFinite(height) ? Math.max(100, height) : 184
}
