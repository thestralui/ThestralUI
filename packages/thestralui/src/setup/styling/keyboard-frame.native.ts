import { getNativeCapabilities } from '../constants/index'
import * as ReactNative from 'react-native'
import type { KeyboardMetrics } from 'react-native'
import { createKeyboardFrame } from '@thestralui/native/environment/keyboard-frame'

export const useKeyboardFrame: (
  beforeAnimation?: boolean
) => KeyboardMetrics | undefined = createKeyboardFrame<ReactNative.KeyboardEvent>(
  ReactNative,
  () => getNativeCapabilities().modules.ThestralBehaviours
)
