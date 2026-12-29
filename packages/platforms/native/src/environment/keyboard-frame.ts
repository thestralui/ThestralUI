import React from 'react'
import type { KeyboardMetrics } from '../../../../contracts/src/environment/insets'

type KeyboardEvent = { duration: number; endCoordinates: KeyboardMetrics }
type Subscription = { remove(): void }
type KeyboardHost<Event extends KeyboardEvent> = {
  Keyboard: {
    metrics?(): KeyboardMetrics | null | undefined
    addListener(
      event:
        | 'keyboardDidShow'
        | 'keyboardDidHide'
        | 'keyboardDidChangeFrame'
        | 'keyboardWillShow'
        | 'keyboardWillChangeFrame'
        | 'keyboardWillHide',
      receive: (event: Event) => void
    ): Subscription
    scheduleLayoutAnimation?(event: Event): void
  }
  Dimensions: {
    get(name: 'screen'): { height: number }
    addEventListener?(event: 'change', receive: () => void): Subscription
  }
  Platform: { OS: string }
  AppState?: {
    addEventListener?(event: 'change', receive: (state: string) => void): Subscription
  }
}
interface KeyboardBridge {
  activeKeyboardWindow?(): Promise<string | undefined>
}

export function createKeyboardFrame<Event extends KeyboardEvent>(
  ReactNative: KeyboardHost<Event>,
  readBridge: () => KeyboardBridge | undefined
) {
  function createKeyboardFrameStore(beforeAnimation: boolean) {
    const { Keyboard, Dimensions, Platform } = ReactNative
    const bridge = readBridge()
    let frame: (KeyboardMetrics & { windowID?: string }) | undefined =
      bridge?.activeKeyboardWindow ? undefined : (Keyboard.metrics?.() ?? undefined)
    return {
      getSnapshot: () => frame,
      subscribe(notify: () => void) {
        let revision = 0
        const update = (metrics?: KeyboardMetrics) => {
          const request = ++revision
          if (metrics && bridge?.activeKeyboardWindow) {
            // Resolve the responder's scene at the event, not later when
            // the form happens to be measured. Ignore late answers after hide.
            const publish = (windowID?: string) => {
              if (request !== revision) return
              frame = windowID ? { ...metrics, windowID } : undefined
              notify()
            }
            bridge.activeKeyboardWindow().then(publish, () => publish())
            return
          }
          frame = metrics
          notify()
        }
        const refresh = () => update(Keyboard.metrics?.() ?? undefined)
        const show = (event: Event) => update(event.endCoordinates)
        const hide = () => update()
        refresh()
        const subscriptions = [
          Keyboard.addListener('keyboardDidShow', show),
          Keyboard.addListener('keyboardDidHide', hide),
        ]
        if (beforeAnimation && Platform.OS === 'ios') {
          const animate = (event: Event) => {
            // Interactive moves have zero duration and already track the finger.
            if (event.duration > 0) Keyboard.scheduleLayoutAnimation?.(event)
          }
          const sync = (event: Event) => {
            const { height, screenY } = event.endCoordinates
            if (height <= 0 || screenY >= Dimensions.get('screen').height) hide()
            else show(event)
          }
          const move = (event: Event) => {
            animate(event)
            sync(event)
          }
          subscriptions.push(
            Keyboard.addListener('keyboardDidChangeFrame', sync),
            Keyboard.addListener('keyboardWillShow', move),
            Keyboard.addListener('keyboardWillChangeFrame', move),
            Keyboard.addListener('keyboardWillHide', (event) => {
              animate(event)
              hide()
            })
          )
        }
        if (Platform.OS === 'android') {
          const resize = Dimensions.addEventListener?.('change', refresh)
          const resume =
            'AppState' in ReactNative &&
            ReactNative.AppState?.addEventListener?.('change', (state) => {
              if (state === 'active') refresh()
            })
          if (resize) subscriptions.push(resize)
          if (resume) subscriptions.push(resume)
        }
        return () => {
          revision++
          subscriptions.forEach((subscription) => subscription.remove())
        }
      },
    }
  }

  return function useKeyboardFrame(beforeAnimation = true): KeyboardMetrics | undefined {
    const store = React.useMemo(
      () => createKeyboardFrameStore(beforeAnimation),
      [beforeAnimation]
    )
    return React.useSyncExternalStore(store.subscribe, store.getSnapshot)
  }
}
