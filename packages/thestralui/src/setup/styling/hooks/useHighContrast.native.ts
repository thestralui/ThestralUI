import { useSyncExternalStore } from 'react'
import * as Native from 'react-native'
import { createContrastStore } from '@thestralui/native/environment/contrast'

const { subscribe, getSnapshot } = createContrastStore(Native)

export const useHighContrast = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => false)
