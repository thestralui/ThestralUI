import type { DragPort } from '@thestralui/contracts/input/drag'

export let dragPort: DragPort

export function bindDragSession(port: DragPort) {
  dragPort = port
}
