# dialog public props

## `@thestralui/dialog:Dialog`, `@thestralui/ui:Dialog`, `thestralui:Dialog`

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

## `@thestralui/dialog:Dialog.Trigger`, `@thestralui/dialog:DialogTrigger`, `@thestralui/ui:Dialog.Trigger`, `@thestralui/ui:DialogTrigger`, `thestralui:Dialog.Trigger`, `thestralui:DialogTrigger`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/dialog:Dialog.Portal`, `@thestralui/dialog:DialogPortal`, `@thestralui/ui:Dialog.Portal`, `@thestralui/ui:DialogPortal`, `thestralui:Dialog.Portal`, `thestralui:DialogPortal`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/dialog:Dialog.Overlay`, `@thestralui/dialog:DialogOverlay`, `@thestralui/ui:Dialog.Overlay`, `@thestralui/ui:DialogOverlay`, `thestralui:Dialog.Overlay`, `thestralui:DialogOverlay`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/dialog:Dialog.Content`, `@thestralui/dialog:DialogContent`, `@thestralui/ui:Dialog.Content`, `@thestralui/ui:DialogContent`, `thestralui:Dialog.Content`, `thestralui:DialogContent`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `bordered?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `branches?` | `Set<HTMLElement> \| undefined` |
| `disableOutsidePointerEvents?` | `boolean \| undefined` |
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
| `trapFocus?` | `boolean \| undefined` |

## `@thestralui/dialog:Dialog.Title`, `@thestralui/dialog:DialogTitle`, `@thestralui/ui:Dialog.Title`, `@thestralui/ui:DialogTitle`, `thestralui:Dialog.Title`, `thestralui:DialogTitle`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| `unstyled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `@thestralui/dialog:Dialog.Description`, `@thestralui/dialog:DialogDescription`, `@thestralui/ui:Dialog.Description`, `@thestralui/ui:DialogDescription`, `thestralui:Dialog.Description`, `thestralui:DialogDescription`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `@thestralui/dialog:Dialog.Close`, `@thestralui/dialog:DialogClose`, `@thestralui/ui:Dialog.Close`, `@thestralui/ui:DialogClose`, `thestralui:Dialog.Close`, `thestralui:DialogClose`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `displayWhenAdapted?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/dialog:Dialog.FocusScope`, `@thestralui/ui:Dialog.FocusScope`, `thestralui:Dialog.FocusScope`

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

## `@thestralui/dialog:Dialog.Adapt`, `@thestralui/ui:Dialog.Adapt`, `thestralui:Dialog.Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `@thestralui/dialog:DialogContentFrame`, `@thestralui/ui:DialogContentFrame`, `thestralui:DialogContentFrame`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `bordered?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `@thestralui/dialog:DialogContext`, `@thestralui/ui:DialogContext`, `thestralui:DialogContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `DialogContextValue` |

## `@thestralui/dialog:DialogContext.Provider`, `@thestralui/dialog:DialogProvider`, `@thestralui/ui:DialogContext.Provider`, `@thestralui/ui:DialogProvider`, `thestralui:DialogContext.Provider`, `thestralui:DialogProvider`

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

## `@thestralui/dialog:DialogContext.Consumer`, `@thestralui/ui:DialogContext.Consumer`, `thestralui:DialogContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: DialogContextValue) => ReactNode` |

## `@thestralui/dialog:DialogOverlayFrame`, `@thestralui/ui:DialogOverlayFrame`, `thestralui:DialogOverlayFrame`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `@thestralui/dialog:DialogPortalFrame`, `@thestralui/ui:DialogPortalFrame`, `thestralui:DialogPortalFrame`

Inherits [thestralui:View](base-view.generated.md).


## `@thestralui/dialog:DialogWarningProvider`, `@thestralui/ui:DialogWarningProvider`, `thestralui:DialogWarningProvider`

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |
| `contentName` | `string` |
| `docsSlug` | `string` |
| `titleName` | `string` |
