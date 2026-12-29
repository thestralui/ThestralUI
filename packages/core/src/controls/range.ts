export function clamp(value: number, [min, max]: [number, number]): number {
  return Math.min(max, Math.max(min, value))
}

function decimalPlaces(number: number) {
  const [mantissa, exponent = '0'] = number.toString().split('e')
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent))
}

function stepsFromMinimum(value: number, min: number, step: number) {
  const span = value - min
  return Number.isFinite(span) ? span / step : (value / 2 - min / 2) / (step / 2)
}

export function inputRange(value: number, min = 0, max = 100, step?: number) {
  min = Number.isFinite(min) ? min : 0
  max = Math.max(min, Number.isFinite(max) ? max : 100)
  step = step != null && Number.isFinite(step) && step > 0 ? step : undefined
  value = Math.max(min, Math.min(max, Number.isFinite(value) ? value : min))
  if (step) {
    const last = Math.floor(stepsFromMinimum(max, min, step) + 1e-10)
    const index = Math.min(last, Math.round(stepsFromMinimum(value, min, step)))
    const precision = Math.max(decimalPlaces(min), decimalPlaces(step))
    const offset = index * step
    const snapped = Number.isFinite(offset)
      ? min + offset
      : (min / 2 + index * (step / 2)) * 2
    if (Number.isFinite(snapped)) {
      value = Math.min(
        max,
        precision <= 100 ? Number(snapped.toFixed(precision)) : snapped
      )
    }
  }
  return { min, max, value, step }
}
