export function revealOffset(delta: number, width: number, open: boolean) {
  return Math.min(width, Math.max(0, (open ? width : 0) + delta))
}

export function settleRow(offset: number, width: number, velocity: number) {
  return Math.abs(velocity) >= 600 ? velocity > 0 : offset >= width / 2
}
