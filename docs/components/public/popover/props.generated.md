# popover public props

## `@thestralui/popover:Popover`, `@thestralui/ui:Popover`, `thestralui:Popover`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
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
| `resize?` | `boolean \| Omit<{ padding?: Padding \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; apply?: ((args: { x: number; y: number; platform: { detectOverflow: (state: MiddlewareState, options?: DetectOverflowOptions \| Derivable<DetectOverflowOptions> \| undefined) => Promise<SideObject>; } & Platform; placement: Placement; strategy: Strategy; initialPlacement: Placement; middlewareData: MiddlewareData; rects: ElementRects; elements: Elements; } & { availableWidth: number; availableHeight: number; }) => Promisable<void>) \| undefined; }, "apply"> \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `zIndex?` | `number \| undefined` |

## `@thestralui/popover:Popover.Anchor`, `@thestralui/popover:Popover.Close`, `@thestralui/popover:PopoverAnchor`, `@thestralui/popover:PopoverClose`, `@thestralui/ui:Popover.Anchor`, `@thestralui/ui:Popover.Close`, `@thestralui/ui:PopoverAnchor`, `@thestralui/ui:PopoverClose`, `thestralui:Popover.Anchor`, `thestralui:Popover.Close`, `thestralui:PopoverAnchor`, `thestralui:PopoverClose`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/popover:Popover.Arrow`, `@thestralui/popover:PopoverArrow`, `@thestralui/ui:Popover.Arrow`, `@thestralui/ui:PopoverArrow`, `thestralui:Popover.Arrow`, `thestralui:PopoverArrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |

## `@thestralui/popover:Popover.Trigger`, `@thestralui/popover:PopoverTrigger`, `@thestralui/ui:Popover.Trigger`, `@thestralui/ui:PopoverTrigger`, `thestralui:Popover.Trigger`, `thestralui:PopoverTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disablePressTrigger?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `@thestralui/popover:Popover.Content`, `@thestralui/popover:PopoverContent`, `@thestralui/ui:Popover.Content`, `@thestralui/ui:PopoverContent`, `thestralui:Popover.Content`, `thestralui:PopoverContent`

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

## `@thestralui/popover:Popover.Adapt`, `@thestralui/ui:Popover.Adapt`, `thestralui:Popover.Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `@thestralui/popover:Popover.ScrollView`, `@thestralui/ui:Popover.ScrollView`, `thestralui:Popover.ScrollView`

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

## `@thestralui/popover:Popover.FocusScope`, `@thestralui/ui:Popover.FocusScope`, `thestralui:Popover.FocusScope`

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

## `@thestralui/popover:PopoverContext`, `@thestralui/ui:PopoverContext`, `thestralui:PopoverContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopoverContextValue` |

## `@thestralui/popover:PopoverContext.Provider`, `@thestralui/ui:PopoverContext.Provider`, `thestralui:PopoverContext.Provider`

| Property | Type |
| --- | --- |
| `adaptScope?` | `string \| undefined` |
| `anchorID?` | `string \| undefined` |
| `anchorTo?` | `Rect \| undefined` |
| `branches?` | `Set<HTMLElement> \| undefined` |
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

## `@thestralui/popover:PopoverContext.Consumer`, `@thestralui/ui:PopoverContext.Consumer`, `thestralui:PopoverContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopoverContextValue) => ReactNode` |

## `@thestralui/popover:PopoverContextProvider`, `@thestralui/ui:PopoverContextProvider`, `thestralui:PopoverContextProvider`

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

## `@thestralui/popover:PopoverTriggerContext`, `@thestralui/ui:PopoverTriggerContext`, `thestralui:PopoverTriggerContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopoverTriggerContextValue` |

## `@thestralui/popover:PopoverTriggerContext.Provider`, `@thestralui/ui:PopoverTriggerContext.Provider`, `thestralui:PopoverTriggerContext.Provider`

| Property | Type |
| --- | --- |
| `anchorTo?` | `Rect \| undefined` |
| `branches?` | `Set<HTMLElement> \| undefined` |
| `children?` | `ReactNode` |
| `hasCustomAnchor?` | `boolean \| undefined` |
| `onOpenToggle?` | `(() => void) \| undefined` |
| `registerTrigger?` | `((id: string, setOpen: PopoverTriggerStateSetter) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `setActiveTrigger?` | `((id: string \| null) => void) \| undefined` |
| `triggerRef?` | `RefObject<any> \| undefined` |
| `unregisterTrigger?` | `((id: string) => void) \| undefined` |
| `value` | `PopoverTriggerContextValue` |

## `@thestralui/popover:PopoverTriggerContext.Consumer`, `@thestralui/ui:PopoverTriggerContext.Consumer`, `thestralui:PopoverTriggerContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopoverTriggerContextValue) => ReactNode` |

## `@thestralui/popover:PopoverZIndexContext`, `@thestralui/popover:PopoverZIndexContext.Provider`, `@thestralui/ui:PopoverZIndexContext`, `@thestralui/ui:PopoverZIndexContext.Provider`, `thestralui:PopoverZIndexContext`, `thestralui:PopoverZIndexContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `number \| undefined` |

## `@thestralui/popover:PopoverZIndexContext.Consumer`, `@thestralui/ui:PopoverZIndexContext.Consumer`, `thestralui:PopoverZIndexContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: number \| undefined) => ReactNode` |
