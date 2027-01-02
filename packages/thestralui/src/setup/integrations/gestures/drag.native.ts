import { responderSession } from '@thestralui/native/input/drag-session'
import { wrapGesture } from '@thestralui/ui/runtime/ports/detector'
import { bindDragSession } from '@thestralui/ui/runtime/ports/drag-session'
import { swipeGesture } from '@thestralui/ui/runtime/ports/swipe'
import { getGestureHandler } from '@thestralui/ui/styling/ports/native-controls'

export function setupDragSession() {
  bindDragSession((axis, owner) => {
    const handler = getGestureHandler()
    const { Gesture, GestureDetector } = handler.state
    const enabled = !!(handler.isEnabled && Gesture && GestureDetector)
    const binding = responderSession(owner, enabled)
    const pan = enabled && swipeGesture(Gesture, axis === 'x', 8, binding.pan)
    return {
      handlers: binding.handlers,
      release: binding.release,
      wrap: (child) => (pan ? wrapGesture(GestureDetector, pan, child) : child),
    }
  })
}
