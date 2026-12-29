import { getNativeCapabilities } from '@thestralui/constants'
import { useEvent } from '@thestralui/use-event'
import { findNodeHandle } from 'react-native'
import type { TargetKey } from '../contracts/hardware-keys'

import { useNativeKeyboardTarget } from './nativeKeyboardTarget'

function tagFor(host: unknown) {
  return findNodeHandle(host as Parameters<typeof findNodeHandle>[0])
}

export function useKeyboardTarget(
  host: unknown,
  axis: string,
  observe: boolean,
  onKey: (event: TargetKey) => void
): () => void {
  return useNativeKeyboardTarget(
    getNativeCapabilities().modules.ThestralBehaviours,
    tagFor,
    host,
    axis,
    observe,
    useEvent(onKey)
  )
}
