import { getNativeCapabilities } from '../constants/index'
import { nativeHost as ReactNative } from '@thestralui/native/rendering/primitives.native'
import type { KeyboardMetrics } from '@thestralui/native/rendering/primitives.native'
import { createKeyboardFrame } from '@thestralui/native/environment/keyboard-frame'

export const useKeyboardFrame: (
  beforeAnimation?: boolean
) => KeyboardMetrics | undefined = createKeyboardFrame<ReactNative.KeyboardEvent>(
  ReactNative,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
