export type Edge = 'top' | 'right' | 'bottom' | 'left'

const allEdges: Edge[] = ['top', 'right', 'bottom', 'left']
const suffixEdges: Record<string, Edge[]> = {
  Horizontal: ['left', 'right'],
  Inline: ['left', 'right'],
  Vertical: ['top', 'bottom'],
  Block: ['top', 'bottom'],
  Start: ['left'],
  InlineStart: ['left'],
  End: ['right'],
  InlineEnd: ['right'],
  Top: ['top'],
  BlockStart: ['top'],
  Bottom: ['bottom'],
  BlockEnd: ['bottom'],
  Left: ['left'],
  Right: ['right'],
}

function safeAreaEdges(key: string): [string, Edge[]] | undefined {
  if (key === 'inset') return ['', allEdges]
  if (/^(top|right|bottom|left)$/.test(key)) return ['', [key as Edge]]
  if (key === 'start') return ['', ['left']]
  if (key === 'end') return ['', ['right']]
  const match = /^(padding|margin)(.*)$/.exec(key)
  if (!match) return
  const edges = match[2] ? suffixEdges[match[2]] : allEdges
  return edges && [match[1], edges]
}

// resolve key="safe" -> array of [edge-key, value] pairs.
// returns undefined if key isn't safe-area-aware.
export function expandWebSafeArea(
  key: string,
  _direction?: unknown,
  _insets?: Record<Edge, number> | null
): Array<[string, string]> | undefined {
  const match = safeAreaEdges(key)
  if (!match) return
  const [base, edges] = match
  return edges.map((edge) => [
    base ? `${base}${edge[0].toUpperCase()}${edge.slice(1)}` : edge,
    `env(safe-area-inset-${edge})`,
  ])
}
export function expandNativeSafeArea(
  key: string,
  direction: unknown,
  insets: Record<Edge, number> | null | undefined,
  isRTL: boolean,
  fallback: (edge: Edge) => number
): Array<[string, number]> | undefined {
  const match = safeAreaEdges(key)
  if (!match) return
  const [base, edges] = match
  const inset = (edge: Edge) => insets?.[edge] ?? fallback(edge)
  if (edges.length === 1) {
    const edge = edges[0]
    const flip =
      /(?:start|end)$/i.test(key) &&
      (direction === 'rtl' || (direction !== 'ltr' && isRTL))
    return [
      [
        key,
        inset(
          flip && edge === 'left' ? 'right' : flip && edge === 'right' ? 'left' : edge
        ),
      ],
    ]
  }
  return edges.map((edge) => [
    base ? `${base}${edge[0].toUpperCase()}${edge.slice(1)}` : edge,
    inset(edge),
  ])
}
