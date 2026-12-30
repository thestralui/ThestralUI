/**
 * Setup gesture handler for ThestralUI native components.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * // auto-setup with all features enabled
 * import './gesture-handler'
 *
 * // or configure selectively
 * import { setupGestureHandler } from './gesture-handler'
 * setupGestureHandler({ pressEvents: true, sheet: false })
 * ```
 *
 * This automatically detects and configures react-native-gesture-handler
 * for use with Sheet and other gesture-aware components.
 */

import { getGestures } from '@thestralui/ui/runtime/runtime'
import { canChangeGestureHandlerEnabled, getGestureHandler } from '../native/gestureState'
import {
  createGestureHandler,
  type GestureHandlerConfig,
} from '@thestralui/gesture-handler/index'

export type { GestureHandlerConfig } from '@thestralui/gesture-handler/index'

let currentConfig: GestureHandlerConfig = {
  pressEvents: true,
  sheet: true,
}

export function getGestureHandlerConfig(): GestureHandlerConfig {
  return currentConfig
}

export function setupGestureHandler(config?: GestureHandlerConfig): void {
  // override config if provided
  if (config) {
    currentConfig = config

    if (
      config.pressEvents !== undefined &&
      !canChangeGestureHandlerEnabled(
        config.pressEvents !== false,
        'setupGestureHandler()'
      )
    ) {
      currentConfig = {
        ...currentConfig,
        pressEvents: getGestureHandler().isEnabled,
      }
    }
  }

  const binding = createGestureHandler(currentConfig)
  if (binding) {
    getGestureHandler().set(binding.press)
    getGestures().sheet = binding.sheet
  }
}

setupGestureHandler()
