import { dragSession } from '@thestralui/web/input/drag-session'
import { bindDragSession } from '@thestralui/ui/runtime/ports/drag-session'

export function setupDragSession() {
  bindDragSession(dragSession)
}
