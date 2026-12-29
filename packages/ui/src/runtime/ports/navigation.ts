import type { ComponentType, ReactElement } from 'react'

export let createNavigationPrimitives: (native: {
  AccessibilityInfo: {
    addEventListener(
      name: 'screenReaderChanged',
      callback: (value: boolean) => void
    ): {
      remove(): void
    }
    isScreenReaderEnabled(): Promise<boolean>
  }
  Platform: {
    OS: string
  }
  Image: ComponentType<{
    source: {
      uri: string
    }
    accessible: boolean
    alt: string
    onError: () => void
    style: {
      width: number | '100%'
      height: number | '100%'
    }
  }>
}) => {
  enterKeyType: () => 'default' | 'none'
  useVoiceOver: () => boolean
  PortraitImage: (props: { uri: string; onError: () => void }) => ReactElement
}

export let dismissSearchKeyboard: <Host>(
  row: Host,
  restoring: boolean,
  material:
    | {
        hideSearchKeyboard?(tag: number): Promise<unknown>
        hideRestoredSearchKeyboard?(tag: number): Promise<unknown>
      }
    | undefined,
  findNodeHandle: (row: Host) => number | null | undefined
) => boolean

type Bounds = { top: number; height: number; left?: number; width?: number }
export type ScrollMeasure = {
  getBoundingClientRect?: () => Bounds
  readonly scrollTop?: number
}

export let measurePane: (
  host: ScrollMeasure
) => (Bounds & { scrollTop?: number }) | undefined

export let measureGroup: (host: ScrollMeasure) => Bounds | undefined

export function bindNavigation(host: {
  createNavigationPrimitives: typeof createNavigationPrimitives
  dismissSearchKeyboard: typeof dismissSearchKeyboard
  measurePane: typeof measurePane
  measureGroup: typeof measureGroup
}) {
  ;({ createNavigationPrimitives, dismissSearchKeyboard, measurePane, measureGroup } =
    host)
}

export let navigationHintColor = function (ink: string, _surface: string) {
  return ink
}

export function bindNavigationHint(host: typeof navigationHintColor) {
  navigationHintColor = host
}
