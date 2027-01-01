export type InkPoint = { x: number; y: number }
export type Stroke = readonly InkPoint[]
export type Signature =
  | { kind: 'typed'; name: string }
  | { kind: 'ink'; strokes: readonly Stroke[] }

export const maxStrokes = 128
export const maxPoints = 16384

function unit(n: number) {
  return Math.min(1, Math.max(0, n))
}

export function sample(x: number, y: number): InkPoint {
  return { x: unit(x), y: unit(y) }
}

function distanceSquared(p: InkPoint, a: InkPoint, b: InkPoint) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const scale = dx * dx + dy * dy
  const t = scale ? unit(((p.x - a.x) * dx + (p.y - a.y) * dy) / scale) : 0
  return (p.x - a.x - t * dx) ** 2 + (p.y - a.y - t * dy) ** 2
}

// Iterative Douglas-Peucker avoids recursion on long, jagged pen strokes.
export function simplify(points: Stroke): Stroke {
  if (points.length < 3) return points
  const end = points.length - 1
  const keep = new Uint8Array(points.length)
  keep[0] = keep[end] = 1
  const stack = [0, end]
  while (stack.length) {
    const last = stack.pop()!
    const first = stack.pop()!
    let farthest = -1
    let threshold = 0.001 ** 2
    for (let i = first + 1; i < last; i++) {
      const distance = distanceSquared(points[i], points[first], points[last])
      if (distance > threshold) {
        threshold = distance
        farthest = i
      }
    }
    if (farthest >= 0) {
      keep[farthest] = 1
      stack.push(first, farthest, farthest, last)
    }
  }
  return points.filter((_, i) => keep[i] === 1)
}

export function appendStroke(
  strokes: readonly Stroke[],
  points: Stroke
): Signature | 'limit' | 'capture' {
  if (
    !points.length ||
    points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))
  )
    return 'capture'
  if (strokes.length >= maxStrokes || points.length > maxPoints) return 'limit'
  const stroke = simplify(points.map(({ x, y }) => sample(x, y)))
  const total = strokes.reduce((n, s) => n + s.length, stroke.length)
  if (total > maxPoints) return 'limit'
  return { kind: 'ink', strokes: [...strokes, stroke] }
}

export function pathData(points: Stroke) {
  return points.map(({ x, y }, i) => (i ? 'L' : 'M') + x * 1000 + ' ' + y * 500).join('')
}

export function sameSignature(a: Signature | null, b: Signature | null) {
  if (a === b) return true
  if (!a || !b || a.kind !== b.kind) return false
  if (a.kind === 'typed') return b.kind === 'typed' && a.name === b.name
  return (
    b.kind === 'ink' &&
    a.strokes.length === b.strokes.length &&
    a.strokes.every((s, i) => {
      const other = b.strokes[i]
      return (
        s === other ||
        (s.length === other.length &&
          s.every((p, j) => p.x === other[j].x && p.y === other[j].y))
      )
    })
  )
}
