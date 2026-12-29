import { createElement, useEffect, useState, type ComponentType } from 'react'

export function createNavigationPrimitives(native: {
  AccessibilityInfo: {
    addEventListener(
      name: 'screenReaderChanged',
      callback: (value: boolean) => void
    ): { remove(): void }
    isScreenReaderEnabled(): Promise<boolean>
  }
  Platform: { OS: string }
  Image: ComponentType<{
    source: { uri: string }
    accessible: boolean
    alt: string
    onError: () => void
    style: { width: number | '100%'; height: number | '100%' }
  }>
}) {
  // React Native maps the generic Enter hint to 'default', which requests
  // Done on Android. IME_ACTION_NONE leaves the keyboard's Return key in place.
  function enterKeyType() {
    return native.Platform.OS === 'ios' ? 'default' : 'none'
  }

  function useVoiceOver() {
    const [enabled, setEnabled] = useState(false)
    useEffect(() => {
      if (native.Platform.OS !== 'ios' && native.Platform.OS !== 'android') return
      let pending = true
      const change = native.AccessibilityInfo.addEventListener(
        'screenReaderChanged',
        (value) => {
          pending = false
          setEnabled(value)
        }
      )
      void native.AccessibilityInfo.isScreenReaderEnabled().then((value) => {
        if (pending) setEnabled(value)
      })
      return () => {
        pending = false
        change.remove()
      }
    }, [])
    return enabled
  }

  function PortraitImage({ uri, onError }: { uri: string; onError: () => void }) {
    return createElement(native.Image, {
      source: { uri },
      accessible: false,
      alt: '',
      onError,
      style:
        native.Platform.OS === 'android'
          ? { width: '100%', height: '100%' }
          : { width: 32, height: 32 },
    })
  }
  return { enterKeyType, useVoiceOver, PortraitImage }
}

export function dismissSearchKeyboard<Host>(
  row: Host,
  restoring: boolean,
  material:
    | {
        hideSearchKeyboard?(tag: number): Promise<unknown>
        hideRestoredSearchKeyboard?(tag: number): Promise<unknown>
      }
    | undefined,
  findNodeHandle: (row: Host) => number | null | undefined
) {
  const hide = restoring
    ? material?.hideRestoredSearchKeyboard
    : material?.hideSearchKeyboard
  if (!hide) return false
  const tag = findNodeHandle(row)
  if (tag == null) return false
  void hide(tag).catch(() => {})
  return true
}

type Bounds = { top: number; height: number; left?: number; width?: number }
export type ScrollMeasure = {
  getBoundingClientRect?: () => Bounds
  readonly scrollTop?: number
}

export function measurePane(host: ScrollMeasure) {
  const pane = host.getBoundingClientRect?.()
  if (!pane || pane.height <= 0) return
  // DOMRect exposes its coordinates through getters, so read each one by name.
  const { top, height, left, width } = pane
  return { top, height, left, width, scrollTop: host.scrollTop }
}

export function measureGroup(host: ScrollMeasure) {
  return host.getBoundingClientRect?.()
}
