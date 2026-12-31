import { getGestures } from '@thestralui/ui/runtime/runtime'
import { canChangeGestureHandlerEnabled, getGestureHandler } from '../native/gestureState'
import {
  createGestureHandler,
  type GestureHandlerConfig,
} from '@thestralui/gesture-handler/index'

export type { GestureHandlerConfig } from '@thestralui/gesture-handler/index'

export function getGestureHandlerConfig(): GestureHandlerConfig {
  return (getGestures().config ??= {
    pressEvents: true,
    sheet: true,
  }) as GestureHandlerConfig
}

/** Configure press handling and Sheet dragging before the first provider mounts. */
export function setupGestureHandler(config?: GestureHandlerConfig): void {
  const gestures = getGestures()
  // override config if provided
  if (config) {
    gestures.config = config

    if (
      config.pressEvents !== undefined &&
      !canChangeGestureHandlerEnabled(
        config.pressEvents !== false,
        'setupGestureHandler()'
      )
    ) {
      gestures.config = {
        ...config,
        pressEvents: getGestureHandler().isEnabled,
      }
    }
  }

  const binding = createGestureHandler(getGestureHandlerConfig())
  if (binding) {
    getGestureHandler().set(binding.press)
    gestures.sheet = binding.sheet
  }
}

setupGestureHandler()
