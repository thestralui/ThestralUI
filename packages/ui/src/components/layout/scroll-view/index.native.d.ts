export * from './scroll-view.parts.native'
import type { ScrollViewInstance, ViewInstance } from '../../../styling/types/native'

// A device scroll responder always returns a native view. The generated
// cross-platform type also permits an HTML element in a browser.
export type ScrollViewRef = Omit<
  ScrollViewInstance,
  'getInnerViewRef' | 'getNativeScrollRef' | 'getScrollResponder'
> & {
  getInnerViewRef(): ViewInstance | null
  getNativeScrollRef(): ScrollViewRef | null
  getScrollResponder(): ScrollViewRef
}
export type {
  ScrollViewMethods,
  WebScrollEvent,
  WebScrollEventHandler,
  WebScrollViewProps,
} from './web-scroll-view'
