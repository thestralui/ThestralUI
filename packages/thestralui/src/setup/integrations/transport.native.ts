import { bindTransport } from '@thestralui/ui/runtime/ports/transport'
import { AppState } from '@thestralui/ui/styling/ports/native-host'

export function withTransport<T>(component: T): T {
  bindTransport({
    isVisible: () => AppState.currentState == null || AppState.currentState === 'active',
    subscribeVisibility(listener) {
      const subscription = AppState.addEventListener('change', (value) =>
        listener(value === 'active')
      )
      return () => subscription.remove()
    },
  })
  return component
}
