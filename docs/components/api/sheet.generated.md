# sheet public props

## `@thestralui/sheet:ParentSheetContext`, `@thestralui/sheet:ParentSheetContext.Provider`, `@thestralui/ui:ParentSheetContext`, `@thestralui/ui:ParentSheetContext.Provider`, `thestralui:ParentSheetContext`, `thestralui:ParentSheetContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `{ zIndex: number; }` |

## `@thestralui/sheet:ParentSheetContext.Consumer`, `@thestralui/ui:ParentSheetContext.Consumer`, `thestralui:ParentSheetContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: { zIndex: number; }) => ReactNode` |

## `@thestralui/sheet:Sheet`, `@thestralui/sheet:Sheet.Root`, `@thestralui/sheet:SheetRoot`, `@thestralui/ui:Sheet`, `@thestralui/ui:Sheet.Root`, `@thestralui/ui:SheetRoot`, `thestralui:Sheet`, `thestralui:Sheet.Root`, `thestralui:SheetRoot`

| Property | Type |
| --- | --- |
| `aria-label?` | `string \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `children?` | `ReactNode` |
| `containerComponent?` | `ComponentType<any> \| undefined` |
| `defaultOpen?` | `boolean \| undefined` |
| `defaultPosition?` | `number \| undefined` |
| `disableDrag?` | `boolean \| undefined` |
| `disableHideWhenClosed?` | `boolean \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `dismissOnOverlayPress?` | `boolean \| undefined` |
| `dismissOnSnapToBottom?` | `boolean \| undefined` |
| `handleDisableScroll?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `moveOnKeyboardChange?` | `boolean \| undefined` |
| `native?` | `boolean \| SheetNativePlatforms[] \| undefined` |
| `onOpenChange?` | `OpenChangeHandler \| undefined` |
| `onPositionChange?` | `PositionChangeHandler \| undefined` |
| `onTransition?` | `((e: SheetTransitionEvent) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `portalProps?` | `PortalProps \| undefined` |
| `position?` | `number \| undefined` |
| `preferAdaptParentOpenState?` | `boolean \| undefined` |
| `ref?` | `Ref<ViewInstance> \| undefined` |
| `scope?` | `string \| undefined` |
| `showsGrabber?` | `boolean \| undefined` |
| `snapPoints?` | `(string \| number)[] \| undefined` |
| `snapPointsMode?` | `SnapPointsMode \| undefined` |
| `transition?` | `TransitionProp \| undefined` |
| `transitionConfig?` | `AnimatedNumberStrategy \| undefined` |
| `unmountChildrenWhenHidden?` | `boolean \| undefined` |
| `zIndex?` | `number \| undefined` |

## `@thestralui/sheet:Sheet.Controlled`, `@thestralui/sheet:SheetControlled`, `@thestralui/ui:Sheet.Controlled`, `@thestralui/ui:SheetControlled`, `thestralui:Sheet.Controlled`, `thestralui:SheetControlled`

| Property | Type |
| --- | --- |
| `aria-label?` | `string \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `children?` | `ReactNode` |
| `containerComponent?` | `ComponentType<any> \| undefined` |
| `defaultOpen?` | `boolean \| undefined` |
| `defaultPosition?` | `number \| undefined` |
| `disableDrag?` | `boolean \| undefined` |
| `disableHideWhenClosed?` | `boolean \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `dismissOnOverlayPress?` | `boolean \| undefined` |
| `dismissOnSnapToBottom?` | `boolean \| undefined` |
| `handleDisableScroll?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `moveOnKeyboardChange?` | `boolean \| undefined` |
| `native?` | `boolean \| SheetNativePlatforms[] \| undefined` |
| `onPositionChange?` | `PositionChangeHandler \| undefined` |
| `onTransition?` | `((e: SheetTransitionEvent) => void) \| undefined` |
| `portalProps?` | `PortalProps \| undefined` |
| `position?` | `number \| undefined` |
| `preferAdaptParentOpenState?` | `boolean \| undefined` |
| `ref?` | `Ref<ViewInstance> \| undefined` |
| `scope?` | `string \| undefined` |
| `showsGrabber?` | `boolean \| undefined` |
| `snapPoints?` | `(string \| number)[] \| undefined` |
| `snapPointsMode?` | `SnapPointsMode \| undefined` |
| `transition?` | `TransitionProp \| undefined` |
| `transitionConfig?` | `AnimatedNumberStrategy \| undefined` |
| `unmountChildrenWhenHidden?` | `boolean \| undefined` |
| `zIndex?` | `number \| undefined` |

## `@thestralui/sheet:Sheet.Container`, `@thestralui/sheet:SheetContainer`, `@thestralui/sheet:SheetControlled.Container`, `@thestralui/ui:Sheet.Container`, `@thestralui/ui:SheetContainer`, `@thestralui/ui:SheetControlled.Container`, `thestralui:Sheet.Container`, `thestralui:SheetContainer`, `thestralui:SheetControlled.Container`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `adjustPaddingForOffscreenContent?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/sheet:Sheet.Background`, `@thestralui/sheet:SheetBackground`, `@thestralui/sheet:SheetControlled.Background`, `@thestralui/ui:Sheet.Background`, `@thestralui/ui:SheetBackground`, `@thestralui/ui:SheetControlled.Background`, `thestralui:Sheet.Background`, `thestralui:SheetBackground`, `thestralui:SheetControlled.Background`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `disableHideBottomOverflow?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/sheet:Sheet.Overlay`, `@thestralui/sheet:Sheet.Handle`, `@thestralui/sheet:SheetControlled.Overlay`, `@thestralui/sheet:SheetControlled.Handle`, `@thestralui/sheet:SheetHandle`, `@thestralui/sheet:SheetOverlay`, `@thestralui/ui:Sheet.Overlay`, `@thestralui/ui:Sheet.Handle`, `@thestralui/ui:SheetControlled.Overlay`, `@thestralui/ui:SheetControlled.Handle`, `@thestralui/ui:SheetHandle`, `@thestralui/ui:SheetOverlay`, `thestralui:Sheet.Overlay`, `thestralui:Sheet.Handle`, `thestralui:SheetControlled.Overlay`, `thestralui:SheetControlled.Handle`, `thestralui:SheetHandle`, `thestralui:SheetOverlay`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/sheet:Sheet.ScrollView`, `@thestralui/sheet:SheetControlled.ScrollView`, `@thestralui/sheet:SheetScrollView`, `@thestralui/ui:Sheet.ScrollView`, `@thestralui/ui:SheetControlled.ScrollView`, `@thestralui/ui:SheetScrollView`, `thestralui:Sheet.ScrollView`, `thestralui:SheetControlled.ScrollView`, `thestralui:SheetScrollView`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `StickyHeaderComponent?` | `StickyHeaderComponentType \| undefined` |
| `alwaysBounceHorizontal?` | `boolean \| undefined` |
| `alwaysBounceVertical?` | `boolean \| undefined` |
| `automaticallyAdjustContentInsets?` | `boolean \| undefined` |
| `automaticallyAdjustKeyboardInsets?` | `boolean \| undefined` |
| `automaticallyAdjustsScrollIndicatorInsets?` | `boolean \| undefined` |
| `bounces?` | `boolean \| undefined` |
| `bouncesZoom?` | `boolean \| undefined` |
| `canCancelContentTouches?` | `boolean \| undefined` |
| `centerContent?` | `boolean \| undefined` |
| `contentContainerStyle?` | `StyleProp<LooseCombinedObjects<CSSProperties, ViewStyle>>` |
| `contentInset?` | `Readonly<{ bottom?: number \| undefined; left?: number \| undefined; right?: number \| undefined; top?: number \| undefined; }> \| undefined` |
| `contentInsetAdjustmentBehavior?` | `"always" \| "never" \| "automatic" \| "scrollableAxes" \| undefined` |
| `contentOffset?` | `Readonly<{ x: number; y: number; }> \| undefined` |
| `decelerationRate?` | `DecelerationRateType \| undefined` |
| `directionalLockEnabled?` | `boolean \| undefined` |
| `disableIntervalMomentum?` | `boolean \| undefined` |
| `disableScrollViewPanResponder?` | `boolean \| undefined` |
| `endFillColor?` | `____ColorValue_Internal \| undefined` |
| `experimental_endDraggingSensitivityMultiplier?` | `number \| undefined` |
| `fadingEdgeLength?` | `number \| { start: number; end: number; } \| undefined` |
| `focusable?` | `boolean \| undefined` |
| `horizontal?` | `boolean \| undefined` |
| `indicatorStyle?` | `"default" \| "black" \| "white" \| undefined` |
| `innerViewRef?` | `Ref<InnerViewInstance> \| undefined` |
| `invertStickyHeaders?` | `boolean \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `keyboardDismissMode?` | `"none" \| "interactive" \| "on-drag" \| undefined` |
| `keyboardShouldPersistTaps?` | `boolean \| "always" \| "never" \| "handled" \| undefined` |
| `maintainVisibleContentPosition?` | `Readonly<{ minIndexForVisible: number; autoscrollToTopThreshold?: number \| undefined; }> \| undefined` |
| `maximumZoomScale?` | `number \| undefined` |
| `minimumZoomScale?` | `number \| undefined` |
| `nestedScrollEnabled?` | `boolean \| undefined` |
| `onContentSizeChange?` | `((contentWidth: number, contentHeight: number) => void) \| undefined` |
| `onKeyboardDidHide?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onKeyboardDidShow?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onKeyboardWillHide?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onKeyboardWillShow?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onMomentumScrollBegin?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onMomentumScrollEnd?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScroll?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScrollBeginDrag?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScrollEndDrag?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScrollToTop?` | `((event: WebScrollEvent) => void) \| undefined` |
| `overScrollMode?` | `"auto" \| "always" \| "never" \| undefined` |
| `pagingEnabled?` | `boolean \| undefined` |
| `persistentScrollbar?` | `boolean \| undefined` |
| `pinchGestureEnabled?` | `boolean \| undefined` |
| `ref?` | `Ref<ScrollViewRef> \| undefined` |
| `refreshControl?` | `ReactElement<{ style?: StyleProp<LooseCombinedObjects<CSSProperties, ViewStyle>>; }, string \| JSXElementConstructor<any>> \| undefined` |
| `scope?` | `string \| undefined` |
| `scrollEnabled?` | `boolean \| undefined` |
| `scrollEventThrottle?` | `number \| undefined` |
| `scrollIndicatorInsets?` | `Readonly<{ bottom?: number \| undefined; left?: number \| undefined; right?: number \| undefined; top?: number \| undefined; }> \| undefined` |
| `scrollPerfTag?` | `string \| undefined` |
| `scrollToOverflowEnabled?` | `boolean \| undefined` |
| `scrollViewRef?` | `Ref<ScrollViewInstance> \| undefined` |
| `scrollsChildToFocus?` | `boolean \| undefined` |
| `scrollsToTop?` | `boolean \| undefined` |
| `showsHorizontalScrollIndicator?` | `boolean \| undefined` |
| `showsVerticalScrollIndicator?` | `boolean \| undefined` |
| `snapToAlignment?` | `"start" \| "end" \| "center" \| undefined` |
| `snapToEnd?` | `boolean \| undefined` |
| `snapToInterval?` | `number \| undefined` |
| `snapToOffsets?` | `readonly number[] \| undefined` |
| `snapToStart?` | `boolean \| undefined` |
| `stickyHeaderHiddenOnScroll?` | `boolean \| undefined` |
| `stickyHeaderIndices?` | `readonly number[] \| undefined` |
| `zoomScale?` | `number \| undefined` |

## `@thestralui/sheet:SheetController`, `@thestralui/ui:SheetController`, `thestralui:SheetController`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `disableDrag?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `onOpenChange?` | `Dispatch<SetStateAction<boolean>> \| ((val: boolean) => void) \| undefined` |
| `onTransition?` | `((e: SheetTransitionEvent) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `skipNextAnimation?` | `boolean \| undefined` |

## `@thestralui/sheet:SheetControllerContext`, `@thestralui/ui:SheetControllerContext`, `thestralui:SheetControllerContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `SheetControllerContextValue or SheetControllerContextValue \| null` |

## `@thestralui/sheet:SheetControllerContext.Provider`, `@thestralui/ui:SheetControllerContext.Provider`, `thestralui:SheetControllerContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `disableDrag?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `onOpenChange?` | `Dispatch<SetStateAction<boolean>> \| ((val: boolean) => void) \| undefined` |
| `onTransition?` | `((e: SheetTransitionEvent) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `skipNextAnimation?` | `boolean \| undefined` |
| `value` | `SheetControllerContextValue or SheetControllerContextValue \| null` |

## `@thestralui/sheet:SheetControllerContext.Consumer`, `@thestralui/ui:SheetControllerContext.Consumer`, `thestralui:SheetControllerContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: SheetControllerContextValue \| null) => ReactNode or (value: SheetControllerContextValue) => ReactNode` |

## `@thestralui/sheet:SheetInsideSheetContext`, `@thestralui/sheet:SheetInsideSheetContext.Provider`, `@thestralui/ui:SheetInsideSheetContext`, `@thestralui/ui:SheetInsideSheetContext.Provider`, `thestralui:SheetInsideSheetContext`, `thestralui:SheetInsideSheetContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `((hasChild: boolean) => void) \| null` |

## `@thestralui/sheet:SheetInsideSheetContext.Consumer`, `@thestralui/ui:SheetInsideSheetContext.Consumer`, `thestralui:SheetInsideSheetContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: ((hasChild: boolean) => void) \| null) => ReactNode` |

## `@thestralui/sheet:SheetSectionRail`, `@thestralui/ui:SheetSectionRail`, `thestralui:Sheet.SectionRail`, `thestralui:SheetControlled.SectionRail`, `thestralui:SheetSectionRail`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `download?` | `string \| boolean \| undefined` |
| `rel?` | `string \| undefined` |
| `sectionPaddingVertical?` | `number \| undefined` |
| `sectionTrailingSpace?` | `number \| undefined` |
| `contentLabel` | `string` |
| `navigationLabel` | `string` |
| `railWidth` | `number` |
| `renderItem` | `(section: T, selected: boolean, select: () => void) => ReactNode` |
| `renderSection` | `(section: T) => ReactNode` |
| `sections` | `readonly T[]` |
| Excluded inherited properties | `children` |
