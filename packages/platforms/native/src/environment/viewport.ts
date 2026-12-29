import { Dimensions } from 'react-native'
import type {
  WindowSize,
  WindowSizeListener,
} from '../../../../contracts/src/environment/viewport'

export function getWindowSize(): WindowSize {
  return Dimensions.get('window')
}

// Hermes can evaluate this module before the native emitter is initialized.
export function subscribe(cb: WindowSizeListener): () => void {
  const subscription = Dimensions.addEventListener('change', ({ window }) => cb(window))
  return () => subscription.remove()
}
