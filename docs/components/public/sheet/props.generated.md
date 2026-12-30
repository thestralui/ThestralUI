# sheet public props

## `thestralui/native:ParentSheetContext`, `thestralui/native:ParentSheetContext.Provider`, `thestralui/unstyled:ParentSheetContext`, `thestralui/unstyled:ParentSheetContext.Provider`, `thestralui/web:ParentSheetContext`, `thestralui/web:ParentSheetContext.Provider`, `thestralui:ParentSheetContext`, `thestralui:ParentSheetContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `{ zIndex: number; }` |

## `thestralui/native:ParentSheetContext.Consumer`, `thestralui/unstyled:ParentSheetContext.Consumer`, `thestralui/web:ParentSheetContext.Consumer`, `thestralui:ParentSheetContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: { zIndex: number; }) => ReactNode` |

## `thestralui/native:Sheet`, `thestralui/native:Sheet.Root`, `thestralui/native:SheetRoot`, `thestralui/sheet:Sheet`, `thestralui/sheet:Sheet.Root`, `thestralui/sheet:SheetRoot`, `thestralui/unstyled:Sheet`, `thestralui/unstyled:Sheet.Root`, `thestralui/unstyled:SheetRoot`, `thestralui/web:Sheet`, `thestralui/web:Sheet.Root`, `thestralui/web:SheetRoot`, `thestralui:Sheet`, `thestralui:Sheet.Root`, `thestralui:SheetRoot`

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
| `modal?` | `boolean \| undefined` |
| `moveOnKeyboardChange?` | `boolean \| undefined` |
| `native?` | `NativeValue<"mobile" \| SheetNativePlatforms> \| undefined` |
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

## `thestralui/native:Sheet.Container`, `thestralui/native:SheetContainer`, `thestralui/native:SheetControlled.Container`, `thestralui/sheet:Sheet.Container`, `thestralui/sheet:SheetContainer`, `thestralui/sheet:SheetControlled.Container`, `thestralui/unstyled:Sheet.Container`, `thestralui/unstyled:SheetContainer`, `thestralui/unstyled:SheetControlled.Container`, `thestralui/web:Sheet.Container`, `thestralui/web:SheetContainer`, `thestralui/web:SheetControlled.Container`, `thestralui:Sheet.Container`, `thestralui:SheetContainer`, `thestralui:SheetControlled.Container`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `adjustPaddingForOffscreenContent?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:Sheet.Background`, `thestralui/native:SheetBackground`, `thestralui/native:SheetControlled.Background`, `thestralui/sheet:Sheet.Background`, `thestralui/sheet:SheetBackground`, `thestralui/sheet:SheetControlled.Background`, `thestralui/unstyled:Sheet.Background`, `thestralui/unstyled:SheetBackground`, `thestralui/unstyled:SheetControlled.Background`, `thestralui/web:Sheet.Background`, `thestralui/web:SheetBackground`, `thestralui/web:SheetControlled.Background`, `thestralui:Sheet.Background`, `thestralui:SheetBackground`, `thestralui:SheetControlled.Background`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disableHideBottomOverflow?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:Sheet.Overlay`, `thestralui/native:Sheet.Handle`, `thestralui/native:SheetControlled.Overlay`, `thestralui/native:SheetControlled.Handle`, `thestralui/native:SheetHandle`, `thestralui/native:SheetOverlay`, `thestralui/sheet:Sheet.Overlay`, `thestralui/sheet:Sheet.Handle`, `thestralui/sheet:SheetControlled.Overlay`, `thestralui/sheet:SheetControlled.Handle`, `thestralui/sheet:SheetHandle`, `thestralui/sheet:SheetOverlay`, `thestralui/unstyled:Sheet.Overlay`, `thestralui/unstyled:Sheet.Handle`, `thestralui/unstyled:SheetControlled.Overlay`, `thestralui/unstyled:SheetControlled.Handle`, `thestralui/unstyled:SheetHandle`, `thestralui/unstyled:SheetOverlay`, `thestralui/web:Sheet.Overlay`, `thestralui/web:Sheet.Handle`, `thestralui/web:SheetControlled.Overlay`, `thestralui/web:SheetControlled.Handle`, `thestralui/web:SheetHandle`, `thestralui/web:SheetOverlay`, `thestralui:Sheet.Overlay`, `thestralui:Sheet.Handle`, `thestralui:SheetControlled.Overlay`, `thestralui:SheetControlled.Handle`, `thestralui:SheetHandle`, `thestralui:SheetOverlay`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:Sheet.ScrollView`, `thestralui/native:SheetControlled.ScrollView`, `thestralui/native:SheetScrollView`, `thestralui/sheet:Sheet.ScrollView`, `thestralui/sheet:SheetControlled.ScrollView`, `thestralui/sheet:SheetScrollView`, `thestralui/unstyled:Sheet.ScrollView`, `thestralui/unstyled:SheetControlled.ScrollView`, `thestralui/unstyled:SheetScrollView`, `thestralui/web:Sheet.ScrollView`, `thestralui/web:SheetControlled.ScrollView`, `thestralui/web:SheetScrollView`, `thestralui:Sheet.ScrollView`, `thestralui:SheetControlled.ScrollView`, `thestralui:SheetScrollView`

Inherits [thestralui:View](../../shared/base-view.generated.md).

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
| `indicatorStyle?` | `"black" \| "white" \| "default" \| undefined` |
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
| `snapToAlignment?` | `"center" \| "start" \| "end" \| undefined` |
| `snapToEnd?` | `boolean \| undefined` |
| `snapToInterval?` | `number \| undefined` |
| `snapToOffsets?` | `readonly number[] \| undefined` |
| `snapToStart?` | `boolean \| undefined` |
| `stickyHeaderHiddenOnScroll?` | `boolean \| undefined` |
| `stickyHeaderIndices?` | `readonly number[] \| undefined` |
| `zoomScale?` | `number \| undefined` |

## `thestralui/native:Sheet.SectionRail`, `thestralui/native:SheetControlled.SectionRail`, `thestralui/native:SheetSectionRail`, `thestralui/sheet:Sheet.SectionRail`, `thestralui/sheet:SheetControlled.SectionRail`, `thestralui/unstyled:SheetSectionRail`, `thestralui/web:Sheet.SectionRail`, `thestralui/web:SheetControlled.SectionRail`, `thestralui/web:SheetSectionRail`, `thestralui:Sheet.SectionRail`, `thestralui:SheetControlled.SectionRail`, `thestralui:SheetSectionRail`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `sectionPaddingVertical?` | `number \| undefined` |
| `sectionTrailingSpace?` | `number \| undefined` |
| `contentLabel` | `string` |
| `navigationLabel` | `string` |
| `railWidth` | `number` |
| `renderItem` | `(section: T, selected: boolean, select: () => void) => ReactNode` |
| `renderSection` | `(section: T) => ReactNode` |
| `sections` | `readonly T[]` |
| Excluded inherited properties | `children` |

## `thestralui/native:Sheet.Controlled`, `thestralui/native:SheetControlled`, `thestralui/sheet:Sheet.Controlled`, `thestralui/sheet:SheetControlled`, `thestralui/unstyled:Sheet.Controlled`, `thestralui/unstyled:SheetControlled`, `thestralui/web:Sheet.Controlled`, `thestralui/web:SheetControlled`, `thestralui:Sheet.Controlled`, `thestralui:SheetControlled`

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
| `modal?` | `boolean \| undefined` |
| `moveOnKeyboardChange?` | `boolean \| undefined` |
| `native?` | `NativeValue<"mobile" \| SheetNativePlatforms> \| undefined` |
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

## `thestralui/native:SheetController`, `thestralui/sheet:SheetController`, `thestralui/unstyled:SheetController`, `thestralui/web:SheetController`, `thestralui:SheetController`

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

## `thestralui/native:SheetControllerContext`, `thestralui/sheet:SheetControllerContext`, `thestralui/unstyled:SheetControllerContext`, `thestralui/web:SheetControllerContext`, `thestralui:SheetControllerContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `SheetControllerContextValue or SheetControllerContextValue \| null` |

## `thestralui/native:SheetControllerContext.Provider`, `thestralui/sheet:SheetControllerContext.Provider`, `thestralui/unstyled:SheetControllerContext.Provider`, `thestralui/web:SheetControllerContext.Provider`, `thestralui:SheetControllerContext.Provider`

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

## `thestralui/native:SheetControllerContext.Consumer`, `thestralui/sheet:SheetControllerContext.Consumer`, `thestralui/unstyled:SheetControllerContext.Consumer`, `thestralui/web:SheetControllerContext.Consumer`, `thestralui:SheetControllerContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: SheetControllerContextValue \| null) => ReactNode or (value: SheetControllerContextValue) => ReactNode` |

## `thestralui/native:SheetInsideSheetContext`, `thestralui/native:SheetInsideSheetContext.Provider`, `thestralui/unstyled:SheetInsideSheetContext`, `thestralui/unstyled:SheetInsideSheetContext.Provider`, `thestralui/web:SheetInsideSheetContext`, `thestralui/web:SheetInsideSheetContext.Provider`, `thestralui:SheetInsideSheetContext`, `thestralui:SheetInsideSheetContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `((hasChild: boolean) => void) \| null` |

## `thestralui/native:SheetInsideSheetContext.Consumer`, `thestralui/unstyled:SheetInsideSheetContext.Consumer`, `thestralui/web:SheetInsideSheetContext.Consumer`, `thestralui:SheetInsideSheetContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: ((hasChild: boolean) => void) \| null) => ReactNode` |

## `thestralui/sheet:SystemPresentation`

| Property | Type |
| --- | --- |
| `anchorID?` | `string \| undefined` |
| `anchorRect?` | `{ x: number; y: number; width: number; height: number; } \| undefined` |
| `anchorRef?` | `{ current: unknown; } \| undefined` |
| `appearance?` | `"dark" \| "light" \| null \| undefined` |
| `disableDrag?` | `boolean \| undefined` |
| `dismissOnOverlayPress?` | `boolean \| undefined` |
| `dismissible?` | `boolean \| undefined` |
| `fitHeight?` | `number \| undefined` |
| `label?` | `string \| undefined` |
| `onAppear?` | `(() => void) \| undefined` |
| `onDismiss?` | `(() => void) \| undefined` |
| `onPositionChange?` | `((position: number) => void) \| undefined` |
| `position?` | `number \| undefined` |
| `ref?` | `Ref<ViewInstance> \| undefined` |
| `showsGrabber?` | `boolean \| undefined` |
| `snapPoints?` | `readonly NativeSheetSnapPoint[] \| undefined` |
| `children` | `ReactNode` |
| `kind` | `"dialog" \| "popover" \| "sheet"` |
| `onOpenChange` | `(open: boolean) => void` |
| `open` | `boolean` |
