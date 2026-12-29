import type { ComponentType, ReactElement } from 'react'

export function createNavigationPrimitives(native: {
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
}): {
  enterKeyType: () => 'default' | 'none'
  useVoiceOver: () => boolean
  PortraitImage: (props: { uri: string; onError: () => void }) => ReactElement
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
): boolean

type Bounds = { top: number; height: number; left?: number; width?: number }
export type ScrollMeasure = {
  getBoundingClientRect?: () => Bounds
  readonly scrollTop?: number
}

export function measurePane(
  host: ScrollMeasure
): (Bounds & { scrollTop?: number }) | undefined
export function measureGroup(host: ScrollMeasure): Bounds | undefined
