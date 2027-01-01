import { bindSnap } from '@thestralui/ui/runtime/ports/snap'
import { connectSnap } from '@thestralui/web/rendering/snap'

export function setupSnap() {
  bindSnap(connectSnap)
}
