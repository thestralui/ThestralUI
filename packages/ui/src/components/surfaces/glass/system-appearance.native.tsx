import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
export { SystemSymbol } from '../../media/icon/control-symbol'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { createFrameClock } from '../../../runtime/ports/device-frames'
import {
  AppState,
  AccessibilityInfo,
  findNodeHandle,
  type ViewInstance,
} from '../../../styling/ports/native-host'
import { observeMaterialTransparency } from '../../../hooks/material-transparency.native'
import { makePreferenceStore, type HapticFeedback } from './appearance'
import { createSelectionReveal } from '../../../runtime/ports/selection-reveal'
import type { RefObject } from 'react'
import { requestReaderFocus as focusReader } from '../../../runtime/ports/reader-focus'
import { performHaptic as feedback } from '../../../runtime/ports/haptics'
import { observePreferences } from '../../../runtime/ports/device-preferences'

export function performHaptic(kind: HapticFeedback) {
  const { modules, platform } = getNativeCapabilities()
  feedback(
    platform === 'ios' ? modules.ThestralAppearance : modules.ThestralMaterial,
    kind
  )
}

function materialHost() {
  const { modules, platform } = getNativeCapabilities()
  return platform === 'android' ? modules.ThestralMaterial : undefined
}

function selectionReveal() {
  const frames = createFrameClock(
    (callback) => renderer.requestFrame(callback),
    (frame) => renderer.cancelFrame(frame),
    () => AppState
  )

  return createSelectionReveal<ViewInstance>(
    materialHost,
    (node) => findNodeHandle(node),
    frames.requestFrame,
    frames.cancelFrame
  )
}
let reveal: ReturnType<typeof selectionReveal> | undefined
/** Attach to the selected choice when changing it can reflow the form. */
export const useMaterialSelectionReveal: (
  value?: string,
  related?: readonly RefObject<ViewInstance | null>[]
) => RefObject<ViewInstance | null> | undefined = (value, related) => {
  reveal ??= selectionReveal()
  return reveal(value, related)
}

export function requestReaderFocus(
  node: Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0]
) {
  focusReader(
    node,
    materialHost(),
    (node) => findNodeHandle(node),
    (target, event) => AccessibilityInfo.sendAccessibilityEvent(target, event)
  )
}

export const useSystemPreferences = makePreferenceStore((receive) =>
  observePreferences(
    receive,
    getNativeCapabilities(),
    () => AccessibilityInfo,
    observeMaterialTransparency
  )
)
