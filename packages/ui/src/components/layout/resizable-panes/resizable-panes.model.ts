export const handleSize = 48

export function paneRange(size: number | undefined, first = 96, second = 96) {
  const available = size === undefined ? undefined : Math.max(0, size - handleSize)
  const a = Number.isFinite(first) ? Math.max(0, first) : 96
  const b = Number.isFinite(second) ? Math.max(0, second) : 96
  const stacked = available !== undefined && (!available || available < a + b)
  const min = available && !stacked ? (a / available) * 100 : 0
  const max = available && !stacked ? 100 - (b / available) * 100 : 100
  return {
    available,
    stacked,
    min,
    max,
    clamp(percent: number) {
      return Math.min(max, Math.max(min, Number.isFinite(percent) ? percent : 50))
    },
  }
}

export function paneKey(
  key: string,
  horizontal: boolean,
  sign: number,
  value: number,
  step: number
) {
  if (key === 'Enter') return 50
  if (key === 'Home') return 0
  if (key === 'End') return 100
  if (key === (horizontal ? 'ArrowLeft' : 'ArrowUp')) return value - step * sign
  if (key === (horizontal ? 'ArrowRight' : 'ArrowDown')) return value + step * sign
}
