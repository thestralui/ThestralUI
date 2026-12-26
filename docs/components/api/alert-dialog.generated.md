# alert-dialog public props

## `@thestralui/alert-dialog:AlertDialog`, `@thestralui/ui:AlertDialog`

| Property | Type |
| --- | --- |
| `cancelable?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `keepChildrenMounted?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `native?` | `(NativeValue<"android" \| "ios" \| "mobile"> & boolean) \| undefined` |
| `onAnimationComplete?` | `((info: { open: boolean; }) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/alert-dialog:AlertDialog.Trigger`, `@thestralui/alert-dialog:AlertDialogTrigger`, `@thestralui/ui:AlertDialog.Trigger`, `@thestralui/ui:AlertDialogTrigger`, `thestralui:AlertDialog.Trigger`, `thestralui:AlertDialogTrigger`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/alert-dialog:AlertDialog.Portal`, `@thestralui/alert-dialog:AlertDialogPortal`, `@thestralui/ui:AlertDialog.Portal`, `@thestralui/ui:AlertDialogPortal`, `thestralui:AlertDialog.Portal`, `thestralui:AlertDialogPortal`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `ref` |

## `@thestralui/alert-dialog:AlertDialog.Overlay`, `@thestralui/alert-dialog:AlertDialogOverlay`, `@thestralui/ui:AlertDialog.Overlay`, `@thestralui/ui:AlertDialogOverlay`, `thestralui:AlertDialog.Overlay`, `thestralui:AlertDialogOverlay`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/alert-dialog:AlertDialog.Content`, `@thestralui/alert-dialog:AlertDialogContent`, `@thestralui/ui:AlertDialog.Content`, `@thestralui/ui:AlertDialogContent`, `thestralui:AlertDialog.Content`, `thestralui:AlertDialogContent`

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
| `onOpenAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `trapFocus?` | `boolean \| undefined` |

## `@thestralui/alert-dialog:AlertDialog.Action`, `@thestralui/alert-dialog:AlertDialog.Cancel`, `@thestralui/alert-dialog:AlertDialog.Destructive`, `@thestralui/alert-dialog:AlertDialogAction`, `@thestralui/alert-dialog:AlertDialogCancel`, `@thestralui/alert-dialog:AlertDialogDestructive`, `@thestralui/ui:AlertDialog.Action`, `@thestralui/ui:AlertDialog.Cancel`, `@thestralui/ui:AlertDialog.Destructive`, `@thestralui/ui:AlertDialogAction`, `@thestralui/ui:AlertDialogCancel`, `@thestralui/ui:AlertDialogDestructive`, `thestralui:AlertDialog.Action`, `thestralui:AlertDialog.Cancel`, `thestralui:AlertDialog.Destructive`, `thestralui:AlertDialogAction`, `thestralui:AlertDialogCancel`, `thestralui:AlertDialogDestructive`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `displayWhenAdapted?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `@thestralui/alert-dialog:AlertDialog.Title`, `@thestralui/alert-dialog:AlertDialogTitle`, `@thestralui/ui:AlertDialog.Title`, `@thestralui/ui:AlertDialogTitle`, `thestralui:AlertDialog.Title`, `thestralui:AlertDialogTitle`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| `unstyled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `@thestralui/alert-dialog:AlertDialog.Description`, `@thestralui/alert-dialog:AlertDialogDescription`, `@thestralui/ui:AlertDialog.Description`, `@thestralui/ui:AlertDialogDescription`, `thestralui:AlertDialog.Description`, `thestralui:AlertDialogDescription`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |

## `thestralui:AlertDialog`

| Property | Type |
| --- | --- |
| `cancelable?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `keepChildrenMounted?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `native?` | `(NativeValue<"android" \| "ios" \| "mobile"> & boolean) \| undefined` |
| `onAnimationComplete?` | `((info: { open: boolean; }) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `ref?` | `Ref<ThestralUIElement> \| undefined` |
| `scope?` | `string \| undefined` |
