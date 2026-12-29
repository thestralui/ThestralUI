import type { Frames } from '../../../../contracts/src/environment/frames'

type Visibility = {
  currentState: string | null | undefined
  addEventListener(event: 'change', listener: (state: string) => void): { remove(): void }
}

// Reading AppState while the native modules are initializing can throw.
export function createFrameClock(
  requestFrame: Frames['requestFrame'],
  cancelFrame: Frames['cancelFrame'],
  appState: () => Visibility
): Frames {
  return {
    requestFrame,
    cancelFrame,
    isVisible: () => appState().currentState === 'active',
    subscribeVisibility(listener) {
      const subscription = appState().addEventListener('change', (state) =>
        listener(state === 'active')
      )
      return () => subscription.remove()
    },
  }
}
