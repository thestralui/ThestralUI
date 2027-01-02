import { connectSnap } from '@thestralui/native/rendering/snap'
import { bindSnap } from '@thestralui/ui/runtime/ports/snap'

export function setupSnap() {
  bindSnap(connectSnap)
}
