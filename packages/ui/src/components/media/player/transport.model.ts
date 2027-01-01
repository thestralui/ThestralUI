export function seconds(value: number, duration: number | null = null) {
  return Math.min(duration ?? Infinity, Number.isFinite(value) ? Math.max(0, value) : 0)
}

export function clock(value: number, format: (value: number) => string) {
  const whole = Math.floor(value)
  return format(Math.floor(whole / 60)) + ':' + format(whole % 60)
}
