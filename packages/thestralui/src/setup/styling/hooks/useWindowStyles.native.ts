import { getSafeArea } from '../../native/index'
import { Dimensions } from '@thestralui/native/rendering/primitives.native'
import { bindWindowStyles } from '@thestralui/ui/styling/media/windowStyles'

function subscribe(update: () => void) {
  const sub = Dimensions.addEventListener('change', update)
  return () => sub.remove()
}
function current() {
  const { width, height, fontScale } = Dimensions.get('window')
  return width + 'x' + height + '@' + fontScale
}

export const { useWindowStyles, useLocalInsets } = bindWindowStyles(
  subscribe,
  current,
  () => {
    const area = getSafeArea().state
    const hook = area.enabled && area.useSafeAreaInsets
    if (hook && 'context' in hook) return hook.context
  }
)
