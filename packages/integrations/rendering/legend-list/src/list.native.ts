import type { LegendListRef } from '@legendapp/list/react-native'

export {
  LegendList as List,
  useIsLastItem,
  type LegendListProps as ListProps,
  type LegendListRef as ListRef,
} from '@legendapp/list/react-native'

// Keep the vendor handle intact for internal measurement and expose every
// imperative request to the rail before forwarding it to the recycler.
export function observeScrollRequests<
  Handle extends Pick<LegendListRef, 'scrollToIndex' | 'scrollToOffset'>,
>(handle: Handle, claim: (offset?: number) => void, verifyFirstIndex: boolean): Handle {
  return {
    ...handle,
    scrollToIndex(options) {
      const first =
        verifyFirstIndex &&
        options.index === 0 &&
        options.animated === false &&
        !options.viewOffset &&
        !options.viewPosition
      claim(first ? 0 : undefined)
      return handle.scrollToIndex(options)
    },
    scrollToOffset(options) {
      claim(options.animated === false ? options.offset : undefined)
      return handle.scrollToOffset(options)
    },
  }
}
