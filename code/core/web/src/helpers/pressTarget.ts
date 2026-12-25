import { isAndroid } from '@thestralui/constants'
import { hooks } from '../setupHooks'
import type { Insets, LayoutEvent, ThestralUIComponentStateRef } from '../types'

export const webPressTarget =
  ':is([data-pressable],.t_press_target,:where(.is_View,.is_Text,.is_DOM):is(button,[role=button],[role=checkbox],[role=combobox],[role=link],[role=radio],[role=switch],[role=tab]))'

const nativeTargetSize = isAndroid ? 48 : 44

function insetFor(dimension: unknown, density?: number) {
  // An unmeasured or collapsed row could otherwise claim its neighbor's center.
  if (typeof dimension !== 'number' || dimension <= 0) return 0
  const inset = Math.max(0, (nativeTargetSize - dimension) / 2)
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
  pressRetentionOffset?: number | Insets | null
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
  density?: number,
  adjacent?: 'row' | 'column',
  gap = 0
) {
  if (process.env.THESTRALUI_TARGET === 'web') return
  // A clipped grid can give each cell an exact hit and release boundary.
  // Restoring automatic insets after layout would let a neighboring cell
  // finish this press even though its parent clips the initial touch.
  if (isAndroid && props.hitSlop === 0 && props.pressRetentionOffset === 0) return
  if (density === undefined && isAndroid)
    density = hooks.getBaseViews?.().getPixelRatio?.()
  const requested = props.hitSlop
  const measured = state.pressInsets
  const x = measured?.x ?? insetFor(style?.width, density)
  const y = measured?.y ?? insetFor(style?.height, density)

  // Keep the supplied insets until layout has resolved the actual frame.
  if (measured || requested == null) {
    // Adjacent controls can each claim half the available gutter. At
    // zero spacing only the perpendicular axis can expand automatically.
    const halfGap = Math.max(0, gap / 2)
    const horizontal = adjacent === 'row' ? Math.min(x, halfGap) : x
    const vertical = adjacent === 'column' ? Math.min(y, halfGap) : y
    props.hitSlop = mergeHitSlop(
      { left: horizontal, right: horizontal, top: vertical, bottom: vertical },
      requested
    )
  }

  const onLayout = props.onLayout
  props.onLayout = (event) => {
    if (state.layoutDisconnected) return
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
