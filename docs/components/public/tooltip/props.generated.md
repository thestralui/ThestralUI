# tooltip public props

## `thestralui/native:Tooltip`, `thestralui/tooltip:Tooltip`, `thestralui/unstyled:Tooltip`, `thestralui/web:Tooltip`, `thestralui:Tooltip`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| FlipOptions \| undefined` |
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
| `resize?` | `boolean \| Omit<SizeOptions, "apply"> \| undefined` |
| `restMs?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| ShiftOptions \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `zIndex?` | `number \| undefined` |

## `thestralui/native:Tooltip.Anchor`, `thestralui/tooltip:Tooltip.Anchor`, `thestralui/unstyled:Tooltip.Anchor`, `thestralui/web:Tooltip.Anchor`, `thestralui:Tooltip.Anchor`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `ref?` | `Ref<unknown> \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:Tooltip.Arrow`, `thestralui/tooltip:Tooltip.Arrow`, `thestralui/unstyled:Tooltip.Arrow`, `thestralui/web:Tooltip.Arrow`, `thestralui:Tooltip.Arrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| ({ default?: string \| number \| UnionableString \| (string & {}) \| undefined; } & { [x: string]: string \| number \| UnionableString \| (string & {}) \| undefined; } & number) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/native:Tooltip.Content`, `thestralui/tooltip:Tooltip.Content`, `thestralui/unstyled:Tooltip.Content`, `thestralui/web:Tooltip.Content`, `thestralui:Tooltip.Content`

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

## `thestralui/native:Tooltip.Trigger`, `thestralui/tooltip:Tooltip.Trigger`, `thestralui/unstyled:Tooltip.Trigger`, `thestralui/web:Tooltip.Trigger`, `thestralui:Tooltip.Trigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disablePressTrigger?` | `boolean \| undefined` |
| `ref?` | `Ref<unknown> \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/native:TooltipGroup`, `thestralui/tooltip:TooltipGroup`, `thestralui/unstyled:TooltipGroup`, `thestralui/web:TooltipGroup`, `thestralui:TooltipGroup`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `delay?` | `Delay \| undefined` |
| `preventAnimation?` | `boolean \| undefined` |
| `timeoutMs?` | `number \| undefined` |

## `thestralui/native:TooltipSimple`, `thestralui/tooltip:TooltipSimple`, `thestralui/unstyled:TooltipSimple`, `thestralui/web:TooltipSimple`, `thestralui:TooltipSimple`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| FlipOptions \| undefined` |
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
| `resize?` | `boolean \| Omit<SizeOptions, "apply"> \| undefined` |
| `restMs?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| `stayInFrame?` | `boolean \| ShiftOptions \| undefined` |
| `strategy?` | `Strategy \| undefined` |
| `zIndex?` | `number \| undefined` |
