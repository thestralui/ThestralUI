import { useSyncExternalStore } from 'react'
import * as Native from 'react-native'
import { createContrastStore } from './nativeContrast'

const { subscribe, getSnapshot } = createContrastStore(Native)

export const useHighContrast = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => false)
