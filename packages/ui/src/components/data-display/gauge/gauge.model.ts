import { numberFormat } from '../../../runtime/numberFormat.model'
import { inputRange } from '@thestralui/core/controls/range'

// Track thickness is shared with the native meter, including flat-color fallbacks.
export const gaugeTrack = { linear: 4, capacity: 8 } as const

export type GaugeProps = {
  label: string
  value: number
  valueLabel?: string
  min?: number
  max?: number
  variant?: 'linear' | 'capacity' | 'circular'
  tint?: string
  testID?: string
  direction?: 'ltr' | 'rtl'
}

export type GaugeGroupProps = Pick<GaugeProps, 'direction' | 'tint' | 'testID'> & {
  readings: readonly Omit<GaugeProps, 'direction' | 'tint'>[]
  spacing: number
  minHeight?: number
}

export function gaugeReading({ value, min, max, valueLabel }: GaugeProps) {
  const bounded = inputRange(value, min, max)
  const range = bounded.max > bounded.min ? bounded : { min: 0, max: 1, value: 0 }
  const span = range.max - range.min
  // Opposite finite endpoints can overflow the span. Only rescale that
  // case so the smallest positive intervals retain their precision.
  const fraction = Number.isFinite(span)
    ? (range.value - range.min) / span
    : (range.value / 2 - range.min / 2) / (range.max / 2 - range.min / 2)
  return {
    ...range,
    fraction,
    text: valueLabel ?? numberFormat({ style: 'percent' }).format(fraction),
  }
}
