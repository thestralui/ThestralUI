import { getSafeArea } from '../../native/index'
import { createInsetsReader } from '@thestralui/native/environment/insets'

export const { inset, resolveSafeAreaVariable, subscribeToSafeArea } =
  createInsetsReader(getSafeArea)
