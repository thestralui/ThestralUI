import type React from 'react'
import { View, type ViewInstance } from 'react-native'
import {
  claimExternalPressOwnership,
  releaseExternalPressOwnership,
} from './gestureState'
import type { PressBoundaryProps } from './types'
import { createPressBoundary } from './createPressBoundary'

export const PressBoundary: (
  props: PressBoundaryProps & { ref?: React.Ref<ViewInstance> }
) => React.ReactNode = createPressBoundary(
  claimExternalPressOwnership,
  releaseExternalPressOwnership,
  (props) => <View {...props} />
)
