import { flushSync } from '../../platform/web/overlay/flushSync'
import { alignItem, type InnerProps } from '@thestralui/floating-ui/inner'
import type { Middleware } from '@thestralui/floating-ui/Floating'

const scrollHost = {
  flush: flushSync,
  topBorder: (element: HTMLElement) => element.clientTop,
  rowTop: (element: HTMLElement) => element.offsetTop,
  height: (element: HTMLElement) => element.offsetHeight,
  visibleHeight: (element: HTMLElement) => element.clientHeight,
  contentHeight: (element: HTMLElement) => element.scrollHeight,
  apply(element: HTMLElement, height: number, top: number) {
    element.style.maxHeight = `${height}px`
    element.scrollTop = top
  },
}

export const inner = (props: InnerProps): Middleware => alignItem(props, scrollHost)
