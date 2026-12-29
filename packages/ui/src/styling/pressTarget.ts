import { isAndroid } from '../runtime/environment'
import { insetFor, adjustedHitSlop } from '../../../core/src/geometry/hit-area'
import { hooks } from './hosts'
import type { Insets, LayoutEvent, ThestralUIComponentStateRef } from './types/types'

export { mergeHitSlop } from '../../../core/src/geometry/hit-area'
export { webPressTarget } from '../../../core/src/style/to-css/webPressTarget'

const nativeTargetSize = isAndroid ? 48 : 44

type PressProps = {
  hitSlop?: number | Insets | null
  pressRetentionOffset?: number | Insets | null
  onLayout?: (event: LayoutEvent) => void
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
  const x = measured?.x ?? insetFor(nativeTargetSize, style?.width, density)
  const y = measured?.y ?? insetFor(nativeTargetSize, style?.height, density)

  // Keep the supplied insets until layout has resolved the actual frame.
  if (measured || requested == null) {
    props.hitSlop = adjustedHitSlop(x, y, adjacent, gap, requested)
  }

  const onLayout = props.onLayout
  props.onLayout = (event) => {
    if (state.layoutDisconnected) return
    const { width, height } = event.nativeEvent.layout
    const nextX = insetFor(nativeTargetSize, width, density)
    const nextY = insetFor(nativeTargetSize, height, density)
    state.pressInsets = { x: nextX, y: nextY }
    if (nextX !== x || nextY !== y || (!measured && requested != null)) {
      state.setState?.((previous) => ({ ...previous }))
    }
    onLayout?.(event)
  }
}
