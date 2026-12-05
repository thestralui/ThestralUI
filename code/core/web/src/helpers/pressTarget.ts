import { isAndroid } from '@thestralui/constants'
import { hooks } from '../setupHooks'
import type { Insets, LayoutEvent, ThestralUIComponentStateRef } from '../types'

const nativeTargetSize = 44

function insetFor(dimension: unknown, density?: number) {
  const inset = Math.max(
    0,
    (nativeTargetSize - (typeof dimension === 'number' ? dimension : 0)) / 2
  )
  if (!density) return inset

  // Android converts dp to float pixels, then truncates hit insets to integers.
  // Aim inside the required pixel when that conversion would lose an edge.
  const pixels = Math.ceil(inset * density)
  return Math.fround(Math.fround(inset) * density) < pixels
    ? (pixels + 0.5) / density
    : inset
}

type PressProps = {
  hitSlop?: number | Insets | null
  onLayout?: (event: LayoutEvent) => void
}

export function mergeHitSlop(
  first: PressProps['hitSlop'],
  second: PressProps['hitSlop']
) {
  function edge(side: keyof Insets) {
    return Math.max(
      typeof first === 'number' ? first : (first?.[side] ?? 0),
      typeof second === 'number' ? second : (second?.[side] ?? 0)
    )
  }

  return {
    left: edge('left'),
    right: edge('right'),
    top: edge('top'),
    bottom: edge('bottom'),
  }
}

export function applyNativePressTarget(
  props: PressProps,
  style: { width?: unknown; height?: unknown } | null | undefined,
  state: ThestralUIComponentStateRef & { pressInsets?: { x: number; y: number } },
  density?: number
) {
  if (density === undefined && isAndroid)
    density = hooks.getBaseViews?.().getPixelRatio?.()
  const requested = props.hitSlop
  const measured = state.pressInsets
  const x = measured?.x ?? insetFor(style?.width, density)
  const y = measured?.y ?? insetFor(style?.height, density)

  // Keep the supplied insets until layout has resolved the actual frame.
  if (measured || requested == null) {
    props.hitSlop = mergeHitSlop({ left: x, right: x, top: y, bottom: y }, requested)
  }

  const onLayout = props.onLayout
  props.onLayout = (event) => {
    const { width, height } = event.nativeEvent.layout
    const nextX = insetFor(width, density)
    const nextY = insetFor(height, density)
    state.pressInsets = { x: nextX, y: nextY }
    if (nextX !== x || nextY !== y || (!measured && requested != null)) {
      state.setState?.((previous) => ({ ...previous }))
    }
    onLayout?.(event)
  }
}
