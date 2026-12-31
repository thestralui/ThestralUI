import type { sliderMessages } from '../../../behaviors/messages/en'

export function getNextSortedValues(
  prevValues: number[] = [],
  nextValue: number,
  atIndex: number
) {
  const nextValues = [...prevValues]
  nextValues[atIndex] = nextValue
  return nextValues.sort((a, b) => a - b)
}

export function convertValueToPercentage(value: number, min: number, max: number) {
  if (!(max > min)) return 0
  const span = max - min
  // Opposite finite endpoints may have a difference larger than Number.MAX_VALUE.
  const position = Number.isFinite(span)
    ? (value - min) / span
    : (value / 2 - min / 2) / (max / 2 - min / 2)
  return position * 100
}

/**
 * Returns a label for each thumb when there are two or more thumbs
 */
export function getLabel(
  index: number,
  totalValues: number,
  messages: typeof sliderMessages
) {
  if (totalValues > 2) {
    return messages['slider.value']
      .replaceAll('{index}', String(index + 1))
      .replaceAll('{total}', String(totalValues))
  }
  if (totalValues === 2) {
    return [messages['slider.minimum'], messages['slider.maximum']][index]
  }
  return undefined
}

/**
 * Given a `values` array and a `nextValue`, determine which value in
 * the array is closest to `nextValue` and return its index.
 *
 * @example
 * // returns 1
 * getClosestValueIndex([10, 30], 25);
 */
export function getClosestValueIndex(values: number[], nextValue: number) {
  if (values.length === 1) return 0
  const distances = values.map((value) => Math.abs(value - nextValue))
  const closestDistance = Math.min(...distances)
  return distances.indexOf(closestDistance)
}

/**
 * Offsets the thumb centre point while sliding to ensure it remains
 * within the bounds of the slider when reaching the edges
 */
export function getThumbInBoundsOffset(width: number, left: number, direction: number) {
  const quarterWidth = width / 4 // changed to quarter width to allow some overlap but not so much
  const halfPercent = 50
  const offset = linearScale([0, halfPercent], [0, quarterWidth])
  return (quarterWidth - offset(left)) * direction
}

/** Check sorted neighbours without rounding an authored off-grid thumb onto a tick. */
export function hasMinStepsBetweenValues(values: number[], steps: number, step = 1) {
  if (!(steps > 0)) return true
  const required = steps * step
  for (let i = 1; i < values.length; i++) {
    const gap = values[i] - values[i - 1]
    if (gap >= required) continue
    if (!(gap > 0)) return false
    // Subtraction can put a valid decimal gap just below the threshold, e.g.
    // 0.3 - 0.2. Preserve the precision of the controls and the requested gap.
    const precision = Math.max(
      getDecimalCount(values[i]),
      getDecimalCount(values[i - 1]),
      getDecimalCount(steps) + getDecimalCount(step)
    )
    if (roundValue(gap, precision) < roundValue(required, precision)) return false
  }
  return true
}

export function snapValueToStep(
  value: number,
  min: number,
  step: number,
  rounding: 'nearest' | 'floor' = 'nearest'
) {
  const distance = value - min
  const position = Number.isFinite(distance)
    ? distance / step
    : (value / 2 - min / 2) / (step / 2)
  // Match the Material input range. Express tolerance in ticks so decimal
  // division (0.3 / 0.1) cannot discard a complete final step.
  const ticks = rounding === 'floor' ? Math.floor(position + 1e-10) : Math.round(position)
  // At this magnitude one machine unit already spans many ticks.
  if (!Number.isFinite(ticks)) return value
  const offset = ticks * step
  return Number.isFinite(offset) ? min + offset : (min / 2 + ticks * (step / 2)) * 2
}

// https://github.com/tmcw-up-for-adoption/simple-linear-scale/blob/master/index.js
export function linearScale(
  input: readonly [number, number],
  output: readonly [number, number]
) {
  return (value: number) => {
    if (input[0] === input[1] || output[0] === output[1]) return output[0]
    const span = output[1] - output[0]
    const progress = (value - input[0]) / (input[1] - input[0])
    if (Number.isFinite(span)) return output[0] + span * progress
    // Interpolate the endpoints directly when the signed range overflows.
    return output[0] * (1 - progress) + output[1] * progress
  }
}

export function getDecimalCount(value: number) {
  const [mantissa, exponent = '0'] = String(value).split('e')
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent))
}

export function roundValue(value: number, decimalCount: number) {
  const rounder = 10 ** decimalCount
  const scaled = value * rounder
  return Number.isFinite(scaled) ? Math.round(scaled) / rounder : value
}
