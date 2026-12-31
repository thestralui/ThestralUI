import { useNativeHost } from '@thestralui/ui/runtime/ports/control-labels'
import { getNativeCapabilities } from '../../constants/index'
import { useEvent } from '@thestralui/ui/runtime/event/index'
import { findNodeHandle } from '@thestralui/native/rendering/primitives.native'
import { useNativeKeyboardTarget } from '@thestralui/native/input/keyboard-target'
import { bindKeyboardTarget } from '@thestralui/ui/behaviors/focus/keyboardTarget'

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
      onKey,
      useNativeHost().bridge
    ),
  useEvent
)
