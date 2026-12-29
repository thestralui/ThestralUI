import { isAndroid } from '@thestralui/constants'
import { unstable_hasExternalPressOwnership } from '@thestralui/native'
import * as native from 'react-native'
import type { GestureResponderEvent } from 'react-native'
import { createPressEvents } from './mainThreadPress'
import { resolvePressability } from './pressability'

function useNativePressability(config: Parameters<typeof native.usePressability>[0]) {
  const usePressability = resolvePressability<typeof native.usePressability>(
    native,
    () => require('react-native/Libraries/Pressability/usePressability').default
  )
  return usePressability(config)
}

export const useMainThreadPressEvents = createPressEvents<GestureResponderEvent>(
  () => isAndroid,
  () => unstable_hasExternalPressOwnership(),
  useNativePressability
)
