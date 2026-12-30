import type { ComponentRef, ForwardedRef, RefObject, UIEvent } from 'react'
import type { NativeScrollEvent } from '../types/native'

type ScrollNode = ComponentRef<'div'>
type Scroll = {
  nativeEvent: Pick<
    NativeScrollEvent,
    'contentOffset' | 'contentSize' | 'layoutMeasurement'
  >
  timeStamp: number
  persist?(): void
}

export let useScrollHost: <Handle>(
  forwardedRef: ForwardedRef<Handle>,
  horizontal: boolean | undefined,
  scrollEventThrottle: number,
  emitScroll: ((event: Scroll) => void) | undefined
) => {
  scrollNodeRef: RefObject<ScrollNode | null>
  innerViewRef: RefObject<ScrollNode | null>
  setScrollNodeRef(node: ScrollNode | null): void
  handleScroll(event: UIEvent<ScrollNode>): void
}

export let observeScrollPages: (
  node: ComponentRef<'span'>,
  content: ComponentRef<'span'>,
  trackFocus: boolean,
  horizontal: boolean | undefined,
  pagingEnabled: boolean | undefined,
  setPageCount: (pages: number) => void
) => (() => void) | undefined

export function bindStylingPortsScrollHost(host: {
  useScrollHost: typeof useScrollHost
  observeScrollPages: typeof observeScrollPages
}) {
  ;({ useScrollHost, observeScrollPages } = host)
}
