import { inputRange } from './inputControlModel'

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

export function gaugeReading({ value, min, max, valueLabel }: GaugeProps) {
  const bounded = inputRange(value, min, max)
  const range = bounded.max > bounded.min ? bounded : { min: 0, max: 1, value: 0 }
  const span = range.max - range.min
  const fraction = span > 0 ? (range.value - range.min) / span : 0
  return {
    ...range,
    fraction,
    text:
      valueLabel ??
      new Intl.NumberFormat(undefined, { style: 'percent' }).format(fraction),
  }
}
