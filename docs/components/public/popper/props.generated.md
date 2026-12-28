# popper public props

## `@thestralui/popper:Popper`, `@thestralui/ui:Popper`, `thestralui:Popper`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| "alignment" \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; fallbackPlacements?: Placement[] \| undefined; fallbackStrategy?: "initialPlacement" \| "bestFit" \| undefined; fallbackAxisSideDirection?: "start" \| "end" \| "none" \| undefined; flipAlignment?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `children?` | `ReactNode` |
| `disableRTL?` | `boolean \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `resize?` | `boolean \| Omit<{ padding?: Padding \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; apply?: ((args: { x: number; y: number; platform: { detectOverflow: (state: MiddlewareState, options?: DetectOverflowOptions \| Derivable<DetectOverflowOptions> \| undefined) => Promise<SideObject>; } & Platform; placement: Placement; strategy: Strategy; initialPlacement: Placement; middlewareData: MiddlewareData; rects: ElementRects; elements: Elements; } & { availableWidth: number; availableHeight: number; }) => Promisable<void>) \| undefined; }, "apply"> \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| { padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; } \| Derivable<{ padding?: Padding \| undefined; mainAxis?: boolean \| undefined; crossAxis?: boolean \| undefined; limiter?: { fn: (state: MiddlewareState) => Coords; options?: any; } \| undefined; rootBoundary?: RootBoundary \| undefined; elementContext?: ElementContext \| undefined; altBoundary?: boolean \| undefined; boundary?: Boundary \| undefined; }> \| undefined` |
| `strategy?` | `Strategy \| undefined` |

## `@thestralui/popper:PopperAnchor`, `@thestralui/ui:PopperAnchor`, `thestralui:PopperAnchor`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `virtualRef?` | `RefObject<any> \| undefined` |

## `@thestralui/popper:PopperArrow`, `@thestralui/ui:PopperArrow`, `thestralui:PopperArrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| ({ default?: UnionableString \| Offset<string \| number> \| undefined; } & { [x: string]: UnionableString \| Offset<string \| number> \| undefined; } & number) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `@thestralui/popper:PopperArrowFrame`, `@thestralui/popper:PopperContentFrame`, `@thestralui/ui:PopperArrowFrame`, `@thestralui/ui:PopperContentFrame`, `thestralui:PopperArrowFrame`, `thestralui:PopperContentFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `@thestralui/popper:PopperContent`, `@thestralui/ui:PopperContent`, `thestralui:PopperContent`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| "even-when-repositioning" \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `@thestralui/popper:PopperContextFast`, `@thestralui/ui:PopperContextFast`, `thestralui:PopperContextFast`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopperContextValue` |

## `@thestralui/popper:PopperContextFast.Provider`, `@thestralui/popper:PopperProviderFast`, `@thestralui/ui:PopperContextFast.Provider`, `@thestralui/ui:PopperProviderFast`, `thestralui:PopperContextFast.Provider`, `thestralui:PopperProviderFast`

| Property | Type |
| --- | --- |
| `arrowRef?` | `Ref<ThestralUIElement> \| undefined` |
| `arrowStyle?` | `(Partial<Coords> & { centerOffset: number; }) \| undefined` |
| `children?` | `ReactNode` |
| `context?` | `FloatingInteractionContext \| undefined` |
| `elements?` | `{ reference: ReferenceType \| null; floating: HTMLElement \| null; } \| undefined` |
| `floatingStyles?` | `CSSProperties \| undefined` |
| `getFloatingProps?` | `((props: { [key: string]: any; ref: any; }) => any) \| undefined` |
| `getReferenceProps?` | `((props: { [key: string]: any; ref: any; }) => any) \| undefined` |
| `hasFloating?` | `boolean \| undefined` |
| `isPositioned?` | `boolean \| undefined` |
| `middlewareData?` | `MiddlewareData \| undefined` |
| `onArrowSize?` | `((val: number) => void) \| undefined` |
| `onHoverReference?` | `((event: any) => void) \| undefined` |
| `onLeaveReference?` | `(() => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `placement?` | `"top" \| "bottom" \| "left" \| "right" \| "top-start" \| "top-end" \| "bottom-start" \| "bottom-end" \| "left-start" \| "left-end" \| "right-start" \| "right-end" \| undefined` |
| `refs?` | `{ reference: MutableRefObject<ReferenceType \| null>; floating: MutableRefObject<HTMLElement \| null>; setReference: (node: ReferenceType \| null) => void; setFloating: (node: HTMLElement \| null) => void; } \| undefined` |
| `scope?` | `string \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `transformOrigin?` | `{ x: string; y: string; } \| undefined` |
| `triggerElements?` | `PopupTriggerMap \| undefined` |
| `update?` | `(() => void) \| undefined` |
| `x?` | `number \| undefined` |
| `y?` | `number \| undefined` |
| `value` | `PopperContextValue` |

## `@thestralui/popper:PopperContextFast.Consumer`, `@thestralui/ui:PopperContextFast.Consumer`, `thestralui:PopperContextFast.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopperContextValue) => ReactNode` |

## `@thestralui/popper:PopperContextSlow`, `@thestralui/ui:PopperContextSlow`, `thestralui:PopperContextSlow`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopperContextSlowValue` |

## `@thestralui/popper:PopperContextSlow.Provider`, `@thestralui/popper:PopperProviderSlow`, `@thestralui/ui:PopperContextSlow.Provider`, `@thestralui/ui:PopperProviderSlow`, `thestralui:PopperContextSlow.Provider`, `thestralui:PopperProviderSlow`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `getReferenceProps?` | `((props: { [key: string]: any; ref: any; }) => any) \| undefined` |
| `onHoverReference?` | `((event: any) => void) \| undefined` |
| `onLeaveReference?` | `(() => void) \| undefined` |
| `refs?` | `{ reference: MutableRefObject<ReferenceType \| null>; floating: MutableRefObject<HTMLElement \| null>; setReference: (node: ReferenceType \| null) => void; setFloating: (node: HTMLElement \| null) => void; } \| undefined` |
| `scope?` | `string \| undefined` |
| `triggerElements?` | `PopupTriggerMap \| undefined` |
| `update?` | `(() => void) \| undefined` |
| `value` | `PopperContextSlowValue` |

## `@thestralui/popper:PopperContextSlow.Consumer`, `@thestralui/ui:PopperContextSlow.Consumer`, `thestralui:PopperContextSlow.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopperContextSlowValue) => ReactNode` |

## `@thestralui/popper:PopperProvider`, `@thestralui/ui:PopperProvider`, `thestralui:PopperProvider`

| Property | Type |
| --- | --- |
| `arrowStyle?` | `(Partial<Coords> & { centerOffset: number; }) \| undefined` |
| `children?` | `ReactNode` |
| `context?` | `FloatingInteractionContext \| undefined` |
| `getFloatingProps?` | `((props: { [key: string]: any; ref: any; }) => any) \| undefined` |
| `getReferenceProps?` | `((props: { [key: string]: any; ref: any; }) => any) \| undefined` |
| `onArrowSize?` | `((val: number) => void) \| undefined` |
| `onHoverReference?` | `((event: any) => void) \| undefined` |
| `onLeaveReference?` | `(() => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `transformOrigin?` | `{ x: string; y: string; } \| undefined` |
| `triggerElements?` | `PopupTriggerMap \| undefined` |
| `arrowRef` | `Ref<ThestralUIElement>` |
| `elements` | `{ reference: ReferenceType \| null; floating: HTMLElement \| null; }` |
| `floatingStyles` | `CSSProperties` |
| `hasFloating` | `boolean` |
| `isPositioned` | `boolean` |
| `middlewareData` | `MiddlewareData` |
| `open` | `boolean` |
| `placement` | `"top" \| "bottom" \| "left" \| "right" \| "top-start" \| "top-end" \| "bottom-start" \| "bottom-end" \| "left-start" \| "left-end" \| "right-start" \| "right-end"` |
| `refs` | `{ reference: MutableRefObject<ReferenceType \| null>; floating: MutableRefObject<HTMLElement \| null>; setReference: (node: ReferenceType \| null) => void; setFloating: (node: HTMLElement \| null) => void; }` |
| `strategy` | `Strategy` |
| `update` | `() => void` |
| `x` | `number` |
| `y` | `number` |
