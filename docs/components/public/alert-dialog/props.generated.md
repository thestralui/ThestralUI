# alert-dialog public props

## `thestralui/alert-dialog:AlertDialog`, `thestralui/native:AlertDialog`, `thestralui/unstyled:AlertDialog`, `thestralui/web:AlertDialog`, `thestralui:AlertDialog`

| Property | Type |
| --- | --- |
| `cancelable?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `disableRemoveScroll?` | `boolean \| undefined` |
| `keepChildrenMounted?` | `boolean \| undefined` |
| `native?` | `(NativeValue<"android" \| "ios" \| "mobile"> & boolean) \| undefined` |
| `onAnimationComplete?` | `((info: { open: boolean; }) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/alert-dialog:AlertDialog.Trigger`, `thestralui/native:AlertDialog.Trigger`, `thestralui/native:AlertDialogTrigger`, `thestralui/unstyled:AlertDialog.Trigger`, `thestralui/unstyled:AlertDialogTrigger`, `thestralui/web:AlertDialog.Trigger`, `thestralui/web:AlertDialogTrigger`, `thestralui:AlertDialog.Trigger`, `thestralui:AlertDialogTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/alert-dialog:AlertDialog.Portal`, `thestralui/native:AlertDialog.Portal`, `thestralui/native:AlertDialogPortal`, `thestralui/unstyled:AlertDialog.Portal`, `thestralui/unstyled:AlertDialogPortal`, `thestralui/web:AlertDialog.Portal`, `thestralui/web:AlertDialogPortal`, `thestralui:AlertDialog.Portal`, `thestralui:AlertDialogPortal`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `ref` |

## `thestralui/alert-dialog:AlertDialog.Title`, `thestralui/native:AlertDialog.Title`, `thestralui/native:AlertDialogTitle`, `thestralui/unstyled:AlertDialog.Title`, `thestralui/unstyled:AlertDialogTitle`, `thestralui/web:AlertDialog.Title`, `thestralui/web:AlertDialogTitle`, `thestralui:AlertDialog.Title`, `thestralui:AlertDialogTitle`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| `unstyled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `thestralui/alert-dialog:AlertDialog.Description`, `thestralui/native:AlertDialog.Description`, `thestralui/native:AlertDialogDescription`, `thestralui/unstyled:AlertDialog.Description`, `thestralui/unstyled:AlertDialogDescription`, `thestralui/web:AlertDialog.Description`, `thestralui/web:AlertDialogDescription`, `thestralui:AlertDialog.Description`, `thestralui:AlertDialogDescription`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |

## `thestralui/alert-dialog:AlertDialog.Action`, `thestralui/alert-dialog:AlertDialog.Cancel`, `thestralui/alert-dialog:AlertDialog.Destructive`, `thestralui/native:AlertDialog.Action`, `thestralui/native:AlertDialog.Cancel`, `thestralui/native:AlertDialog.Destructive`, `thestralui/native:AlertDialogAction`, `thestralui/native:AlertDialogCancel`, `thestralui/native:AlertDialogDestructive`, `thestralui/unstyled:AlertDialog.Action`, `thestralui/unstyled:AlertDialog.Cancel`, `thestralui/unstyled:AlertDialog.Destructive`, `thestralui/unstyled:AlertDialogAction`, `thestralui/unstyled:AlertDialogCancel`, `thestralui/unstyled:AlertDialogDestructive`, `thestralui/web:AlertDialog.Action`, `thestralui/web:AlertDialog.Cancel`, `thestralui/web:AlertDialog.Destructive`, `thestralui/web:AlertDialogAction`, `thestralui/web:AlertDialogCancel`, `thestralui/web:AlertDialogDestructive`, `thestralui:AlertDialog.Action`, `thestralui:AlertDialog.Cancel`, `thestralui:AlertDialog.Destructive`, `thestralui:AlertDialogAction`, `thestralui:AlertDialogCancel`, `thestralui:AlertDialogDestructive`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `displayWhenAdapted?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/alert-dialog:AlertDialog.Overlay`, `thestralui/alert-dialog:AlertDialogOverlay`, `thestralui/native:AlertDialog.Overlay`, `thestralui/native:AlertDialogOverlay`, `thestralui/unstyled:AlertDialog.Overlay`, `thestralui/unstyled:AlertDialogOverlay`, `thestralui/web:AlertDialog.Overlay`, `thestralui/web:AlertDialogOverlay`, `thestralui:AlertDialog.Overlay`, `thestralui:AlertDialogOverlay`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `open?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/alert-dialog:AlertDialog.Content`, `thestralui/alert-dialog:AlertDialogContent`, `thestralui/native:AlertDialog.Content`, `thestralui/native:AlertDialogContent`, `thestralui/unstyled:AlertDialog.Content`, `thestralui/unstyled:AlertDialogContent`, `thestralui/web:AlertDialog.Content`, `thestralui/web:AlertDialogContent`, `thestralui:AlertDialog.Content`, `thestralui:AlertDialogContent`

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
| `onOpenAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `scope?` | `string \| undefined` |
