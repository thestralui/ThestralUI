export function targetInset(minimum: number, side: number, min: unknown, max: unknown) {
  const lower = typeof min === 'number' ? min : 0
  const upper = typeof max === 'number' ? max : Infinity
  return Math.max(0, minimum - Math.max(lower, Math.min(side, upper))) / 2
}
