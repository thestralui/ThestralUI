export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { getNativeCapabilities } from '@thestralui/constants'
import { createFrameClock } from './frames.native'
import {
  AppState,
  AccessibilityInfo,
  findNodeHandle,
  type ViewInstance,
} from 'react-native'
import { observeMaterialTransparency } from './materialTransparency.native'
import { makePreferenceStore, type HapticFeedback } from './appearanceModel'
import { createSelectionReveal } from './selectionReveal'
import type { RefObject } from 'react'
import { requestReaderFocus as focusReader } from './readerFocus'
import { performHaptic as feedback } from './haptics'
import { observePreferences } from './devicePreferences'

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

const frames = createFrameClock(
  (callback) => requestAnimationFrame(callback),
  (frame) => cancelAnimationFrame(frame),
  () => AppState
)

/** Attach to the selected choice when changing it can reflow the form. */
export const useMaterialSelectionReveal: (
  value?: string,
  related?: readonly RefObject<ViewInstance | null>[]
) => RefObject<ViewInstance | null> | undefined = createSelectionReveal<ViewInstance>(
  materialHost,
  (node) => findNodeHandle(node),
  frames.requestFrame,
  frames.cancelFrame
)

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
