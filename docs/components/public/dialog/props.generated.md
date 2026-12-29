# dialog public props

## `thestralui/dialog:Dialog`, `thestralui/native:Dialog`, `thestralui/unstyled:Dialog`, `thestralui/web:Dialog`, `thestralui:Dialog`

| Property | Type |
| --- | --- |
| `cancelable?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `keepChildrenMounted?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `onAnimationComplete?` | `((info: { open: boolean; }) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/dialog:Dialog.Trigger`, `thestralui/native:Dialog.Trigger`, `thestralui/native:DialogTrigger`, `thestralui/unstyled:Dialog.Trigger`, `thestralui/unstyled:DialogTrigger`, `thestralui/web:Dialog.Trigger`, `thestralui/web:DialogTrigger`, `thestralui:Dialog.Trigger`, `thestralui:DialogTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/dialog:Dialog.Portal`, `thestralui/native:Dialog.Portal`, `thestralui/native:DialogPortal`, `thestralui/unstyled:Dialog.Portal`, `thestralui/unstyled:DialogPortal`, `thestralui/web:Dialog.Portal`, `thestralui/web:DialogPortal`, `thestralui:Dialog.Portal`, `thestralui:DialogPortal`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/dialog:Dialog.Title`, `thestralui/native:Dialog.Title`, `thestralui/native:DialogTitle`, `thestralui/unstyled:Dialog.Title`, `thestralui/unstyled:DialogTitle`, `thestralui/web:Dialog.Title`, `thestralui/web:DialogTitle`, `thestralui:Dialog.Title`, `thestralui:DialogTitle`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| `unstyled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/dialog:Dialog.Description`, `thestralui/native:Dialog.Description`, `thestralui/native:DialogDescription`, `thestralui/unstyled:Dialog.Description`, `thestralui/unstyled:DialogDescription`, `thestralui/web:Dialog.Description`, `thestralui/web:DialogDescription`, `thestralui:Dialog.Description`, `thestralui:DialogDescription`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/dialog:Dialog.Close`, `thestralui/native:Dialog.Close`, `thestralui/native:DialogClose`, `thestralui/unstyled:Dialog.Close`, `thestralui/unstyled:DialogClose`, `thestralui/web:Dialog.Close`, `thestralui/web:DialogClose`, `thestralui:Dialog.Close`, `thestralui:DialogClose`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `displayWhenAdapted?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/dialog:Dialog.FocusScope`, `thestralui/native:Dialog.FocusScope`, `thestralui/unstyled:Dialog.FocusScope`, `thestralui/web:Dialog.FocusScope`, `thestralui:Dialog.FocusScope`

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

## `thestralui/dialog:Dialog.Adapt`, `thestralui/native:Dialog.Adapt`, `thestralui/unstyled:Dialog.Adapt`, `thestralui/web:Dialog.Adapt`, `thestralui:Dialog.Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `thestralui/dialog:Dialog.Overlay`, `thestralui/dialog:DialogOverlay`, `thestralui/native:Dialog.Overlay`, `thestralui/native:DialogOverlay`, `thestralui/unstyled:Dialog.Overlay`, `thestralui/unstyled:DialogOverlay`, `thestralui/web:Dialog.Overlay`, `thestralui/web:DialogOverlay`, `thestralui:Dialog.Overlay`, `thestralui:DialogOverlay`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/dialog:Dialog.Content`, `thestralui/dialog:DialogContent`, `thestralui/native:Dialog.Content`, `thestralui/native:DialogContent`, `thestralui/unstyled:Dialog.Content`, `thestralui/unstyled:DialogContent`, `thestralui/web:Dialog.Content`, `thestralui/web:DialogContent`, `thestralui:Dialog.Content`, `thestralui:DialogContent`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `bordered?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `onBlurCapture?` | `((event: FrameFocusEvent<"onBlurCapture">) => void) \| undefined` |
| `onCloseAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusCapture?` | `((event: FrameFocusEvent<"onFocusCapture">) => void) \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onOpenAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:DialogContentFrame`, `thestralui/unstyled:DialogContentFrame`, `thestralui/web:DialogContentFrame`, `thestralui:DialogContentFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `bordered?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `thestralui/native:DialogContext`, `thestralui/unstyled:DialogContext`, `thestralui/web:DialogContext`, `thestralui:DialogContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `DialogContextValue` |

## `thestralui/native:DialogContext.Provider`, `thestralui/native:DialogProvider`, `thestralui/unstyled:DialogContext.Provider`, `thestralui/unstyled:DialogProvider`, `thestralui/web:DialogContext.Provider`, `thestralui/web:DialogProvider`, `thestralui:DialogContext.Provider`, `thestralui:DialogProvider`

| Property | Type |
| --- | --- |
| `adaptScope?` | `string \| undefined` |
| `cancelable?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `contentId?` | `string \| undefined` |
| `contentRef?` | `RefObject<ThestralUIElement \| null> \| undefined` |
| `descriptionId?` | `string \| undefined` |
| `descriptionPresent?` | `boolean \| undefined` |
| `dialogScope?` | `string \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `forceMount?` | `boolean \| undefined` |
| `hasPresentParts?` | `boolean \| undefined` |
| `keepChildrenMounted?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `native?` | `boolean \| undefined` |
| `onAnimationComplete?` | `((info: { open: boolean; }) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onOpenToggle?` | `(() => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `setDescriptionPresent?` | `((present: boolean) => void) \| undefined` |
| `setPartPresence?` | `((id: string, present: boolean) => void) \| undefined` |
| `setTitlePresent?` | `((present: boolean) => void) \| undefined` |
| `titleId?` | `string \| undefined` |
| `titlePresent?` | `boolean \| undefined` |
| `triggerRef?` | `RefObject<ThestralUIElement \| null> \| undefined` |
| `value` | `DialogContextValue` |

## `thestralui/native:DialogContext.Consumer`, `thestralui/unstyled:DialogContext.Consumer`, `thestralui/web:DialogContext.Consumer`, `thestralui:DialogContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: DialogContextValue) => ReactNode` |

## `thestralui/native:DialogOverlayFrame`, `thestralui/unstyled:DialogOverlayFrame`, `thestralui/web:DialogOverlayFrame`, `thestralui:DialogOverlayFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `thestralui/native:DialogPortalFrame`, `thestralui/unstyled:DialogPortalFrame`, `thestralui/web:DialogPortalFrame`, `thestralui:DialogPortalFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `thestralui/native:DialogWarningProvider`, `thestralui/unstyled:DialogWarningProvider`, `thestralui/web:DialogWarningProvider`, `thestralui:DialogWarningProvider`

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |
| `contentName` | `string` |
| `docsSlug` | `string` |
| `titleName` | `string` |
