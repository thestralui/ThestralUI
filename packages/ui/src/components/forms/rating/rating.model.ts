export function ratingScore(value: number | null, max: number, step: number) {
  if (value == null || !Number.isFinite(value)) return null
  return Math.max(step, Math.min(max, Math.round(value / step) * step))
}

export function ratingKey(
  key: string,
  current: number,
  max: number,
  step: number,
  rtl: boolean
) {
  switch (key) {
    case 'Home':
      return step
    case 'End':
      return max
    case 'ArrowUp':
      return Math.min(max, current + step)
    case 'ArrowDown':
      return Math.max(step, current - step)
    case 'ArrowRight':
    case 'ArrowLeft':
      return ratingScore(
        current + ((key === 'ArrowRight') !== rtl ? step : -step),
        max,
        step
      )!
  }
}
