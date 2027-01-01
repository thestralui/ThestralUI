# fast-list public props

## `thestralui/native:FastList`, `thestralui/web:FastList`, `thestralui:FastList`

| Property | Type |
| --- | --- |
| `ItemSeparatorComponent?` | `ComponentType<{ leadingItem: Item; }> \| null \| undefined` |
| `ListFooterComponent?` | `Supplement \| undefined` |
| `ListHeaderComponent?` | `Supplement \| undefined` |
| `accessibilityLabel?` | `string \| undefined` |
| `accessibilityPageIndex?` | `number \| undefined` |
| `accessibilityScrollMode?` | `"all" \| "window" \| { pageSize: number; } \| undefined` |
| `autoHeightPageIndex?` | `number \| undefined` |
| `bounces?` | `boolean \| undefined` |
| `contentInsetAdjustmentBehavior?` | `"always" \| "never" \| "automatic" \| "scrollableAxes" \| undefined` |
| `decelerationRate?` | `DecelerationRateType \| undefined` |
| `dir?` | `"ltr" \| "rtl" \| undefined` |
| `disableIntervalMomentum?` | `boolean \| undefined` |
| `estimatedItemSize?` | `number \| undefined` |
| `extraData?` | `unknown` |
| `getFixedItemSize?` | `((item: Item, index: number, type: string \| undefined) => number \| undefined) \| undefined` |
| `getItemType?` | `((item: Item, index: number) => string \| undefined) \| undefined` |
| `horizontal?` | `boolean \| undefined` |
| `indicatorStyle?` | `"black" \| "white" \| "default" \| undefined` |
| `initialContentReady?` | `boolean \| undefined` |
| `initialScrollAtEnd?` | `boolean \| undefined` |
| `initialScrollIndex?` | `number \| IndexTarget \| undefined` |
| `initialScrollOffset?` | `number \| undefined` |
| `keyExtractor?` | `((item: Item, index: number) => string) \| undefined` |
| `keyboardShouldPersistTaps?` | `"always" \| "never" \| "handled" \| undefined` |
| `loadingPlaceholder?` | `ReactElement<unknown, string \| JSXElementConstructor<any>> \| undefined` |
| `onEndReached?` | `((info: { distanceFromEnd: number; }) => void) \| null \| undefined` |
| `onEndReachedThreshold?` | `number \| null \| undefined` |
| `onLoad?` | `((info: { elapsedTimeInMs: number; }) => void) \| undefined` |
| `onMomentumScrollEnd?` | `ScrollHandler \| undefined` |
| `onRefresh?` | `(() => void) \| undefined` |
| `onScroll?` | `ScrollHandler \| undefined` |
| `onScrollBeginDrag?` | `ScrollHandler \| undefined` |
| `onScrollEndDrag?` | `ScrollHandler \| undefined` |
| `ref?` | `Ref<FastListRef> \| undefined` |
| `refScrollView?` | `((instance: ScrollHost \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<ScrollHost \| null> \| ((instance: ScrollViewInstance \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<ScrollViewInstance \| null> \| null \| undefined` |
| `refreshing?` | `boolean \| undefined` |
| `role?` | `Role \| undefined` |
| `scrollControls?` | `{ previousLabel: string; nextLabel: string; placement?: "overlay" \| "below" \| undefined; } \| undefined` |
| `scrollEventThrottle?` | `number \| undefined` |
| `selectedTabIndex?` | `number \| undefined` |
| `selectedTabOffset?` | `number \| undefined` |
| `showsHorizontalScrollIndicator?` | `boolean \| undefined` |
| `showsVerticalScrollIndicator?` | `boolean \| undefined` |
| `snapToIndices?` | `number[] \| undefined` |
| `snapToInterval?` | `number \| undefined` |
| `style?` | `(CSSProperties & ViewStyle) \| undefined` |
| `data` | `readonly Item[]` |
| `renderItem` | `(row: ListRow<Item>) => ReactNode` |
| `renderList` | `WebRenderer \| NativeRenderer` |
