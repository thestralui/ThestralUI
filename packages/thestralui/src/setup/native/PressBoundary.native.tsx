import type React from 'react'
import {
  nativeHost,
  type GestureResponderEvent,
  type ViewInstance,
} from '@thestralui/native/rendering/primitives.native'
import {
  claimExternalPressOwnership,
  releaseExternalPressOwnership,
} from './gestureState'
import type { PressBoundaryProps } from './types'
import { createPressBoundary } from '@thestralui/native/input/press-boundary'

export const PressBoundary: (
  props: PressBoundaryProps & { ref?: React.Ref<ViewInstance> }
) => React.ReactNode = createPressBoundary<GestureResponderEvent, ViewInstance>(
  claimExternalPressOwnership,
  releaseExternalPressOwnership,
  (props) => <nativeHost.View {...props} />
)
