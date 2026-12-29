# popover public props

## `thestralui/native:Popover`, `thestralui/popover:Popover`, `thestralui/unstyled:Popover`, `thestralui/web:Popover`, `thestralui:Popover`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| FlipOptions \| undefined` |
| `anchorID?` | `string \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `disableDismissable?` | `boolean \| undefined` |
| `disableFocus?` | `boolean \| undefined` |
| `disableRTL?` | `boolean \| undefined` |
| `hoverable?` | `boolean \| UseHoverProps \| undefined` |
| `keepChildrenMounted?` | `boolean \| "lazy" \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `onOpenChange?` | `((open: boolean, via?: PopoverVia \| undefined) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `ref?` | `Ref<Popover> \| undefined` |
| `resize?` | `boolean \| Omit<SizeOptions, "apply"> \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| ShiftOptions \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `zIndex?` | `number \| undefined` |

## `thestralui/native:Popover.Anchor`, `thestralui/native:Popover.Close`, `thestralui/native:PopoverAnchor`, `thestralui/native:PopoverClose`, `thestralui/popover:Popover.Anchor`, `thestralui/popover:Popover.Close`, `thestralui/unstyled:Popover.Anchor`, `thestralui/unstyled:Popover.Close`, `thestralui/unstyled:PopoverAnchor`, `thestralui/unstyled:PopoverClose`, `thestralui/web:Popover.Anchor`, `thestralui/web:Popover.Close`, `thestralui/web:PopoverAnchor`, `thestralui/web:PopoverClose`, `thestralui:Popover.Anchor`, `thestralui:Popover.Close`, `thestralui:PopoverAnchor`, `thestralui:PopoverClose`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/native:Popover.Arrow`, `thestralui/native:PopoverArrow`, `thestralui/popover:Popover.Arrow`, `thestralui/popover:PopoverArrow`, `thestralui/unstyled:Popover.Arrow`, `thestralui/unstyled:PopoverArrow`, `thestralui/web:Popover.Arrow`, `thestralui/web:PopoverArrow`, `thestralui:Popover.Arrow`, `thestralui:PopoverArrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |

## `thestralui/native:Popover.Trigger`, `thestralui/native:PopoverTrigger`, `thestralui/popover:Popover.Trigger`, `thestralui/unstyled:Popover.Trigger`, `thestralui/unstyled:PopoverTrigger`, `thestralui/web:Popover.Trigger`, `thestralui/web:PopoverTrigger`, `thestralui:Popover.Trigger`, `thestralui:PopoverTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disablePressTrigger?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/native:Popover.Content`, `thestralui/native:PopoverContent`, `thestralui/popover:Popover.Content`, `thestralui/popover:PopoverContent`, `thestralui/unstyled:Popover.Content`, `thestralui/unstyled:PopoverContent`, `thestralui/web:Popover.Content`, `thestralui/web:PopoverContent`, `thestralui:Popover.Content`, `thestralui:PopoverContent`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `alwaysDisable?` | `{ focus?: boolean \| undefined; 'remove-scroll'?: boolean \| undefined; dismiss?: boolean \| undefined; } \| undefined` |
| `animatePosition?` | `boolean \| "even-when-repositioning" \| undefined` |
| `disableFocusScope?` | `boolean \| undefined` |
| `enableRemoveScroll?` | `boolean \| undefined` |
| `forceMount?` | `boolean \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `lazyMount?` | `boolean \| undefined` |
| `onBlurCapture?` | `((event: FrameFocusEvent<"onBlurCapture">) => void) \| undefined` |
| `onCloseAutoFocus?` | `false \| ((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusCapture?` | `((event: FrameFocusEvent<"onFocusCapture">) => void) \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onOpenAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `trapFocus?` | `boolean \| undefined` |

## `thestralui/native:Popover.Adapt`, `thestralui/popover:Popover.Adapt`, `thestralui/unstyled:Popover.Adapt`, `thestralui/web:Popover.Adapt`, `thestralui:Popover.Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `thestralui/native:Popover.ScrollView`, `thestralui/popover:Popover.ScrollView`, `thestralui/unstyled:Popover.ScrollView`, `thestralui/web:Popover.ScrollView`, `thestralui:Popover.ScrollView`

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

## `thestralui/native:Popover.FocusScope`, `thestralui/popover:Popover.FocusScope`, `thestralui/unstyled:Popover.FocusScope`, `thestralui/web:Popover.FocusScope`, `thestralui:Popover.FocusScope`

| Property | Type |
| --- | --- |
| `__scopeFocusScope?` | `Scope` |
| `children?` | `ReactNode` |
| `enabled?` | `boolean \| undefined` |
| `focusOnIdle?` | `number \| boolean \| { min?: number \| undefined; max?: number \| undefined; } \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `noFocus?` | `boolean \| undefined` |
| `onMountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onUnmountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `trapped?` | `boolean \| undefined` |

## `thestralui/native:PopoverContext`, `thestralui/unstyled:PopoverContext`, `thestralui/web:PopoverContext`, `thestralui:PopoverContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopoverContextValue` |

## `thestralui/native:PopoverContext.Provider`, `thestralui/unstyled:PopoverContext.Provider`, `thestralui/web:PopoverContext.Provider`, `thestralui:PopoverContext.Provider`

| Property | Type |
| --- | --- |
| `adaptScope?` | `string \| undefined` |
| `anchorID?` | `string \| undefined` |
| `anchorTo?` | `Rect \| undefined` |
| `branches?` | `Set<HTMLSpanElement> \| undefined` |
| `breakpointActive?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `closeReasonRef?` | `RefObject<OpenChangeReason \| undefined> \| undefined` |
| `contentId?` | `string \| undefined` |
| `customAnchorRef?` | `RefObject<any> \| undefined` |
| `disableDismissable?` | `boolean \| undefined` |
| `hasCustomAnchor?` | `boolean \| undefined` |
| `hoverable?` | `boolean \| object \| undefined` |
| `id?` | `string \| undefined` |
| `keepChildrenMounted?` | `boolean \| "lazy" \| undefined` |
| `native?` | `boolean \| undefined` |
| `onCustomAnchorAdd?` | `(() => void) \| undefined` |
| `onCustomAnchorRemove?` | `(() => void) \| undefined` |
| `onOpenChange?` | `((open: boolean, via: "hover" \| "press") => void) \| undefined` |
| `onOpenToggle?` | `(() => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `popoverScope?` | `string \| undefined` |
| `scope?` | `string \| undefined` |
| `triggerRef?` | `RefObject<any> \| undefined` |
| `value` | `PopoverContextValue` |

## `thestralui/native:PopoverContext.Consumer`, `thestralui/unstyled:PopoverContext.Consumer`, `thestralui/web:PopoverContext.Consumer`, `thestralui:PopoverContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopoverContextValue) => ReactNode` |

## `thestralui/native:PopoverContextProvider`, `thestralui/unstyled:PopoverContextProvider`, `thestralui/web:PopoverContextProvider`, `thestralui:PopoverContextProvider`

| Property | Type |
| --- | --- |
| `adaptScope?` | `string \| undefined` |
| `anchorID?` | `string \| undefined` |
| `anchorTo?` | `Rect \| undefined` |
| `breakpointActive?` | `boolean \| undefined` |
| `closeReasonRef?` | `RefObject<OpenChangeReason \| undefined> \| undefined` |
| `contentId?` | `string \| undefined` |
| `disableDismissable?` | `boolean \| undefined` |
| `hasCustomAnchor?` | `boolean \| undefined` |
| `hoverable?` | `boolean \| object \| undefined` |
| `id?` | `string \| undefined` |
| `keepChildrenMounted?` | `boolean \| "lazy" \| undefined` |
| `native?` | `boolean \| undefined` |
| `onCustomAnchorAdd?` | `(() => void) \| undefined` |
| `onCustomAnchorRemove?` | `(() => void) \| undefined` |
| `children` | `ReactNode` |
| `onOpenChange` | `(open: boolean, via?: "hover" \| "press" \| undefined) => void` |
| `onOpenToggle` | `() => void` |
| `open` | `boolean` |
| `scope` | `string` |
| `triggerRef` | `RefObject<any>` |

## `thestralui/native:PopoverTriggerContext`, `thestralui/unstyled:PopoverTriggerContext`, `thestralui/web:PopoverTriggerContext`, `thestralui:PopoverTriggerContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopoverTriggerContextValue` |

## `thestralui/native:PopoverTriggerContext.Provider`, `thestralui/unstyled:PopoverTriggerContext.Provider`, `thestralui/web:PopoverTriggerContext.Provider`, `thestralui:PopoverTriggerContext.Provider`

| Property | Type |
| --- | --- |
| `anchorTo?` | `Rect \| undefined` |
| `branches?` | `Set<HTMLSpanElement> \| undefined` |
| `children?` | `ReactNode` |
| `hasCustomAnchor?` | `boolean \| undefined` |
| `onOpenToggle?` | `(() => void) \| undefined` |
| `registerTrigger?` | `((id: string, setOpen: PopoverTriggerStateSetter) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `setActiveTrigger?` | `((id: string \| null) => void) \| undefined` |
| `triggerRef?` | `RefObject<any> \| undefined` |
| `unregisterTrigger?` | `((id: string) => void) \| undefined` |
| `value` | `PopoverTriggerContextValue` |

## `thestralui/native:PopoverTriggerContext.Consumer`, `thestralui/unstyled:PopoverTriggerContext.Consumer`, `thestralui/web:PopoverTriggerContext.Consumer`, `thestralui:PopoverTriggerContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopoverTriggerContextValue) => ReactNode` |

## `thestralui/native:PopoverZIndexContext`, `thestralui/native:PopoverZIndexContext.Provider`, `thestralui/unstyled:PopoverZIndexContext`, `thestralui/unstyled:PopoverZIndexContext.Provider`, `thestralui/web:PopoverZIndexContext`, `thestralui/web:PopoverZIndexContext.Provider`, `thestralui:PopoverZIndexContext`, `thestralui:PopoverZIndexContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `number \| undefined` |

## `thestralui/native:PopoverZIndexContext.Consumer`, `thestralui/unstyled:PopoverZIndexContext.Consumer`, `thestralui/web:PopoverZIndexContext.Consumer`, `thestralui:PopoverZIndexContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: number \| undefined) => ReactNode` |
