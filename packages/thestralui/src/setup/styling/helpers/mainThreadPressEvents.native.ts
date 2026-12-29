import { isAndroid } from '../../constants/index'
import { unstable_hasExternalPressOwnership } from '../../native/index'
import type { nativeHost as native } from '@thestralui/native/rendering/primitives.native'
import type { GestureResponderEvent } from '@thestralui/native/rendering/primitives.native'
import { createPressEvents } from '@thestralui/native/input/main-thread-press'
import { getPressability } from '@thestralui/native/input/pressability'

function useNativePressability(config: Parameters<typeof native.usePressability>[0]) {
  const usePressability = getPressability()
  return usePressability(config)
}

export const useMainThreadPressEvents = createPressEvents<GestureResponderEvent>(
  () => isAndroid,
  () => unstable_hasExternalPressOwnership(),
  useNativePressability
)
