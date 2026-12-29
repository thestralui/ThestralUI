import { getNativeCapabilities } from '@thestralui/constants'
import { useEvent } from '@thestralui/use-event'
import { findNodeHandle } from 'react-native'
import { useNativeKeyboardTarget } from './nativeKeyboardTarget'
import { bindKeyboardTarget } from './keyboardTargetPolicy'

function tagFor(host: unknown) {
  return findNodeHandle(host as Parameters<typeof findNodeHandle>[0])
}

export const useKeyboardTarget = bindKeyboardTarget(
  (host, axis, observe, onKey) =>
    useNativeKeyboardTarget(
      getNativeCapabilities().modules.ThestralBehaviours,
      tagFor,
      host,
      axis,
      observe,
      onKey
    ),
  useEvent
)
