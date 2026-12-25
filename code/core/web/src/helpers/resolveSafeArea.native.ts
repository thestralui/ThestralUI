import { I18nManager } from 'react-native'
// safe-area value resolution (native).
//
// reads insets from the global state set up by @thestralui/native/setup-safe-area
// (which keeps react-native-safe-area-context's provider snapshot in
// globalThis.__thestralui_safe_area__).
//
// access is via the global rather than a direct import to avoid a circular
// dependency between @thestralui/core and @thestralui/native.

type Edge = 'top' | 'bottom' | 'left' | 'right'

const propEdges: Record<string, Edge | Edge[]> = {
  padding: ['top', 'right', 'bottom', 'left'],
  paddingTop: 'top',
  paddingBottom: 'bottom',
  paddingLeft: 'left',
  paddingRight: 'right',
  paddingHorizontal: ['left', 'right'],
  paddingVertical: ['top', 'bottom'],
  paddingStart: 'left',
  paddingEnd: 'right',
  paddingBlock: ['top', 'bottom'],
  paddingInline: ['left', 'right'],
  paddingBlockStart: 'top',
  paddingBlockEnd: 'bottom',
  paddingInlineStart: 'left',
  paddingInlineEnd: 'right',
  margin: ['top', 'right', 'bottom', 'left'],
  marginTop: 'top',
  marginBottom: 'bottom',
  marginLeft: 'left',
  marginRight: 'right',
  marginHorizontal: ['left', 'right'],
  marginVertical: ['top', 'bottom'],
  marginStart: 'left',
  marginEnd: 'right',
  marginBlock: ['top', 'bottom'],
  marginInline: ['left', 'right'],
  marginBlockStart: 'top',
  marginBlockEnd: 'bottom',
  marginInlineStart: 'left',
  marginInlineEnd: 'right',
  inset: ['top', 'right', 'bottom', 'left'],
  top: 'top',
  bottom: 'bottom',
  left: 'left',
  right: 'right',
  start: 'left',
  end: 'right',
}

const edgeToPascal: Record<Edge, string> = {
  top: 'Top',
  bottom: 'Bottom',
  left: 'Left',
  right: 'Right',
}

const baseKeyForExpansion: Record<string, string> = {
  padding: 'padding',
  paddingHorizontal: 'padding',
  paddingVertical: 'padding',
  paddingBlock: 'padding',
  paddingInline: 'padding',
  margin: 'margin',
  marginHorizontal: 'margin',
  marginVertical: 'margin',
  marginBlock: 'margin',
  marginInline: 'margin',
  inset: '',
}

function getInsetForEdge(edge: Edge): number {
  const g = globalThis as any
  // matches createGlobalState('safe_area', ...) in @thestralui/native
  const state = g.__thestralui_safe_area__
  if (state?.enabled && state.initialMetrics) {
    return state.initialMetrics.insets[edge] ?? 0
  }
  return 0
}

export function expandSafeAreaValue(
  key: string,
  direction?: unknown,
  insets?: Record<Edge, number> | null
): Array<[string, number]> | undefined {
  const inset = (edge: Edge) => insets?.[edge] ?? getInsetForEdge(edge)
  const edges = propEdges[key]
  if (!edges) return undefined
  if (typeof edges === 'string') {
    const flip =
      /(?:start|end)$/i.test(key) &&
      (direction === 'rtl' || (direction !== 'ltr' && I18nManager?.isRTL))
    const edge =
      flip && edges === 'left' ? 'right' : flip && edges === 'right' ? 'left' : edges
    return [[key, inset(edge)]]
  }
  const base = baseKeyForExpansion[key]
  if (base === '') {
    return edges.map((e) => [e, inset(e)])
  }
  return edges.map((e) => [`${base}${edgeToPascal[e]}`, inset(e)])
}
