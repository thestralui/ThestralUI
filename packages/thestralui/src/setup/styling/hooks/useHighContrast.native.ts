import { useSyncExternalStore } from 'react'
import { nativeHost as Native } from '@thestralui/native/rendering/primitives.native'
import { createContrastStore } from '@thestralui/native/environment/contrast'

const { subscribe, getSnapshot } = createContrastStore(Native)

export const useHighContrast = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => false)
