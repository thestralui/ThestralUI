import { Dimensions } from 'react-native'
import type {
  WindowSize,
  WindowSizeListener,
} from '@thestralui/contracts/environment/viewport'

export function getWindowSize(): WindowSize {
  return Dimensions.get('window')
}

// Hermes can evaluate this module before the native emitter is initialized.
export function subscribe(cb: WindowSizeListener): () => void {
  const subscription = Dimensions.addEventListener(
    'change',
    ({ window }: { window: WindowSize }) => cb(window)
  )
  return () => subscription.remove()
}
