import { getNativeCapabilities } from '@thestralui/constants'
import * as ReactNative from 'react-native'
import type { KeyboardMetrics } from 'react-native'
import { createKeyboardFrame } from './keyboardFrameStore'

export const useKeyboardFrame: (
  beforeAnimation?: boolean
) => KeyboardMetrics | undefined = createKeyboardFrame<ReactNative.KeyboardEvent>(
  ReactNative,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
