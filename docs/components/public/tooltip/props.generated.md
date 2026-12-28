# tooltip public props

## `@thestralui/tooltip:Tooltip`, `@thestralui/ui:Tooltip`, `thestralui:Tooltip`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `children?` | `ReactNode` |
| `delay?` | `number \| { open?: number \| undefined; close?: number \| undefined; } \| undefined` |
| `disableAutoCloseOnScroll?` | `boolean \| undefined` |
| `disableRTL?` | `boolean \| undefined` |
| `focus?` | `{ enabled?: boolean \| undefined; visibleOnly?: boolean \| undefined; } \| undefined` |
| `groupId?` | `string \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `resize?` | `boolean \| Omit<{ padding?: Padding \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; apply?: ((args: { x: number; y: number; platform: { detectOverflow: (state: MiddlewareState, options?: DetectOverflowOptions \| Derivable<DetectOverflowOptions> \| undefined) => Promise<SideObject>; } & Platform; placement: Placement; strategy: Strategy; initialPlacement: Placement; middlewareData: MiddlewareData; rects: ElementRects; elements: Elements; } & { availableWidth: number; availableHeight: number; }) => Promisable<void>) \| undefined; }, "apply"> \| undefined` |
| `restMs?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `zIndex?` | `number \| undefined` |

## `@thestralui/tooltip:Tooltip.Anchor`, `@thestralui/ui:Tooltip.Anchor`, `thestralui:Tooltip.Anchor`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `ref?` | `Ref<unknown> \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/tooltip:Tooltip.Arrow`, `@thestralui/ui:Tooltip.Arrow`, `thestralui:Tooltip.Arrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| ({ default?: UnionableString \| Offset<string \| number> \| undefined; } & { [x: string]: UnionableString \| Offset<string \| number> \| undefined; } & number) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `@thestralui/tooltip:Tooltip.Content`, `@thestralui/ui:Tooltip.Content`, `thestralui:Tooltip.Content`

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

## `@thestralui/tooltip:Tooltip.Trigger`, `@thestralui/ui:Tooltip.Trigger`, `thestralui:Tooltip.Trigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disablePressTrigger?` | `boolean \| undefined` |
| `ref?` | `Ref<unknown> \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `@thestralui/tooltip:TooltipGroup`, `@thestralui/ui:TooltipGroup`, `thestralui:TooltipGroup`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `delay?` | `Delay \| undefined` |
| `preventAnimation?` | `boolean \| undefined` |
| `timeoutMs?` | `number \| undefined` |

## `@thestralui/tooltip:TooltipSimple`, `@thestralui/ui:TooltipSimple`, `thestralui:TooltipSimple`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `children?` | `ReactNode` |
| `contentProps?` | `GetFinalProps<RNThestralUIViewNonStyleProps, StackStyleBase, {}> \| undefined` |
| `delay?` | `number \| { open?: number \| undefined; close?: number \| undefined; } \| undefined` |
| `disableAutoCloseOnScroll?` | `boolean \| undefined` |
| `disableRTL?` | `boolean \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `focus?` | `{ enabled?: boolean \| undefined; visibleOnly?: boolean \| undefined; } \| undefined` |
| `groupId?` | `string \| undefined` |
| `label?` | `ReactNode` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `resize?` | `boolean \| Omit<{ padding?: Padding \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; apply?: ((args: { x: number; y: number; platform: { detectOverflow: (state: MiddlewareState, options?: DetectOverflowOptions \| Derivable<DetectOverflowOptions> \| undefined) => Promise<SideObject>; } & Platform; placement: Placement; strategy: Strategy; initialPlacement: Placement; middlewareData: MiddlewareData; rects: ElementRects; elements: Elements; } & { availableWidth: number; availableHeight: number; }) => Promisable<void>) \| undefined; }, "apply"> \| undefined` |
| `restMs?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| `stayInFrame?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `zIndex?` | `number \| undefined` |
