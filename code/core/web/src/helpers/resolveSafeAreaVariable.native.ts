import { getSafeArea } from '@thestralui/native'
import { createInsetsReader } from './nativeInsets'

export const { inset, resolveSafeAreaVariable, subscribeToSafeArea } =
  createInsetsReader(getSafeArea)
