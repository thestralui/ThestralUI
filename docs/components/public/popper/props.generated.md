# popper public props

## `thestralui/native:Popper`, `thestralui/unstyled:Popper`, `thestralui/web:Popper`, `thestralui:Popper`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| FlipOptions \| undefined` |
| `children?` | `ReactNode` |
| `disableRTL?` | `boolean \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `resize?` | `boolean \| Omit<SizeOptions, "apply"> \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| ShiftOptions \| undefined` |
| `strategy?` | `Strategy \| undefined` |

## `thestralui/native:PopperAnchor`, `thestralui/unstyled:PopperAnchor`, `thestralui/web:PopperAnchor`, `thestralui:PopperAnchor`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `virtualRef?` | `RefObject<any> \| undefined` |

## `thestralui/native:PopperArrow`, `thestralui/unstyled:PopperArrow`, `thestralui/web:PopperArrow`, `thestralui:PopperArrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| ({ default?: string \| number \| UnionableString \| (string & {}) \| undefined; } & { [x: string]: string \| number \| UnionableString \| (string & {}) \| undefined; } & number) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/native:PopperArrowFrame`, `thestralui/native:PopperContentFrame`, `thestralui/unstyled:PopperArrowFrame`, `thestralui/unstyled:PopperContentFrame`, `thestralui/web:PopperArrowFrame`, `thestralui/web:PopperContentFrame`, `thestralui:PopperArrowFrame`, `thestralui:PopperContentFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `thestralui/native:PopperContent`, `thestralui/unstyled:PopperContent`, `thestralui/web:PopperContent`, `thestralui:PopperContent`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| "even-when-repositioning" \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/native:PopperContextFast`, `thestralui/unstyled:PopperContextFast`, `thestralui/web:PopperContextFast`, `thestralui:PopperContextFast`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopperContextValue` |

## `thestralui/native:PopperContextFast.Provider`, `thestralui/native:PopperProviderFast`, `thestralui/unstyled:PopperContextFast.Provider`, `thestralui/unstyled:PopperProviderFast`, `thestralui/web:PopperContextFast.Provider`, `thestralui/web:PopperProviderFast`, `thestralui:PopperContextFast.Provider`, `thestralui:PopperProviderFast`

| Property | Type |
| --- | --- |
| `arrow?` | `{ x?: number \| undefined; y?: number \| undefined; centerOffset: number; } \| undefined` |
| `arrowRef?` | `Ref<ThestralUIElement> \| undefined` |
| `arrowStyle?` | `(Partial<Coords> & { centerOffset: number; }) \| undefined` |
| `children?` | `ReactNode` |
| `context?` | `FloatingInteractionContext \| undefined` |
| `elements?` | `{ reference: ThestralUIElement \| ReferenceType \| null; floating: ThestralUIElement \| null; } \| undefined` |
| `getFloatingProps?` | `((props: { ref: unknown; }) => Pick<ViewProps, "role" \| "aria-modal" \| "aria-label" \| "aria-labelledby"> & Pick<AriaAttributes, "aria-describedby"> & { style?: object \| undefined; }) \| undefined` |
| `getReferenceProps?` | `((props: { ref: unknown; }) => AnchorProps \| undefined) \| undefined` |
| `hasFloating?` | `boolean \| undefined` |
| `isPositioned?` | `boolean \| undefined` |
| `middlewareData?` | `{ arrow?: (Partial<Coords> & { centerOffset: number; }) \| undefined; checkFloating?: { hasFloating: boolean; } \| undefined; transformOrigin?: { x: string; y: string; } \| undefined; hide?: { referenceHidden?: boolean \| undefined; } \| undefined; viewportBounds?: { maxWidth?: number \| undefined; maxHeight?: number \| undefined; } \| undefined; measurement?: { opening: symbol; reference: unknown; floating: unknown; } \| undefined; } \| undefined` |
| `onArrowSize?` | `((val: number) => void) \| undefined` |
| `onHoverReference?` | `((event: unknown) => void) \| undefined` |
| `onLeaveReference?` | `(() => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `placement?` | `"top" \| "bottom" \| "left" \| "right" \| "top-start" \| "top-end" \| "bottom-start" \| "bottom-end" \| "left-start" \| "left-end" \| "right-start" \| "right-end" \| undefined` |
| `refs?` | `{ setReference(host: ThestralUIElement \| ReferenceType \| null): void; setFloating(host: ThestralUIElement \| null): void; reference: RefObject<ThestralUIElement \| ReferenceType \| null>; floating: RefObject<ThestralUIElement \| null>; } \| undefined` |
| `scope?` | `string \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `transformOrigin?` | `{ x: string; y: string; } \| undefined` |
| `triggerElements?` | `PopupTriggerMap \| undefined` |
| `update?` | `(() => void) \| undefined` |
| `x?` | `number \| undefined` |
| `y?` | `number \| undefined` |
| `value` | `PopperContextValue` |

## `thestralui/native:PopperContextFast.Consumer`, `thestralui/unstyled:PopperContextFast.Consumer`, `thestralui/web:PopperContextFast.Consumer`, `thestralui:PopperContextFast.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopperContextValue) => ReactNode` |

## `thestralui/native:PopperContextSlow`, `thestralui/unstyled:PopperContextSlow`, `thestralui/web:PopperContextSlow`, `thestralui:PopperContextSlow`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PopperContextSlowValue` |

## `thestralui/native:PopperContextSlow.Provider`, `thestralui/native:PopperProviderSlow`, `thestralui/unstyled:PopperContextSlow.Provider`, `thestralui/unstyled:PopperProviderSlow`, `thestralui/web:PopperContextSlow.Provider`, `thestralui/web:PopperProviderSlow`, `thestralui:PopperContextSlow.Provider`, `thestralui:PopperProviderSlow`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `getReferenceProps?` | `((props: { ref: unknown; }) => AnchorProps \| undefined) \| undefined` |
| `onHoverReference?` | `((event: any) => void) \| undefined` |
| `onLeaveReference?` | `(() => void) \| undefined` |
| `refs?` | `{ setReference(host: ThestralUIElement \| ReferenceType \| null): void; setFloating(host: ThestralUIElement \| null): void; reference: RefObject<ThestralUIElement \| ReferenceType \| null>; floating: RefObject<ThestralUIElement \| null>; } \| undefined` |
| `scope?` | `string \| undefined` |
| `triggerElements?` | `PopupTriggerMap \| undefined` |
| `update?` | `(() => void) \| undefined` |
| `value` | `PopperContextSlowValue` |

## `thestralui/native:PopperContextSlow.Consumer`, `thestralui/unstyled:PopperContextSlow.Consumer`, `thestralui/web:PopperContextSlow.Consumer`, `thestralui:PopperContextSlow.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PopperContextSlowValue) => ReactNode` |

## `thestralui/native:PopperProvider`, `thestralui/unstyled:PopperProvider`, `thestralui/web:PopperProvider`, `thestralui:PopperProvider`

| Property | Type |
| --- | --- |
| `arrow?` | `{ x?: number \| undefined; y?: number \| undefined; centerOffset: number; } \| undefined` |
| `arrowStyle?` | `(Partial<Coords> & { centerOffset: number; }) \| undefined` |
| `children?` | `ReactNode` |
| `context?` | `FloatingInteractionContext \| undefined` |
| `getFloatingProps?` | `((props: { ref: unknown; }) => Pick<ViewProps, "role" \| "aria-modal" \| "aria-label" \| "aria-labelledby"> & Pick<AriaAttributes, "aria-describedby"> & { style?: object \| undefined; }) \| undefined` |
| `getReferenceProps?` | `((props: { ref: unknown; }) => AnchorProps \| undefined) \| undefined` |
| `onArrowSize?` | `((val: number) => void) \| undefined` |
| `onHoverReference?` | `((event: unknown) => void) \| undefined` |
| `onLeaveReference?` | `(() => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `transformOrigin?` | `{ x: string; y: string; } \| undefined` |
| `triggerElements?` | `PopupTriggerMap \| undefined` |
| `arrowRef` | `Ref<ThestralUIElement>` |
| `elements` | `{ reference: ThestralUIElement \| ReferenceType \| null; floating: ThestralUIElement \| null; }` |
| `hasFloating` | `boolean` |
| `isPositioned` | `boolean` |
| `middlewareData` | `{ arrow?: (Partial<Coords> & { centerOffset: number; }) \| undefined; checkFloating?: { hasFloating: boolean; } \| undefined; transformOrigin?: { x: string; y: string; } \| undefined; hide?: { referenceHidden?: boolean \| undefined; } \| undefined; viewportBounds?: { maxWidth?: number \| undefined; maxHeight?: number \| undefined; } \| undefined; measurement?: { opening: symbol; reference: unknown; floating: unknown; } \| undefined; }` |
| `open` | `boolean` |
| `placement` | `"top" \| "bottom" \| "left" \| "right" \| "top-start" \| "top-end" \| "bottom-start" \| "bottom-end" \| "left-start" \| "left-end" \| "right-start" \| "right-end"` |
| `refs` | `{ setReference(host: ThestralUIElement \| ReferenceType \| null): void; setFloating(host: ThestralUIElement \| null): void; reference: RefObject<ThestralUIElement \| ReferenceType \| null>; floating: RefObject<ThestralUIElement \| null>; }` |
| `strategy` | `Strategy` |
| `update` | `() => void` |
| `x` | `number` |
| `y` | `number` |
