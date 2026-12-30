# toast public props

## `thestralui/native:Toast`, `thestralui/toast:Toast`, `thestralui/unstyled:Toast`, `thestralui/web:Toast`, `thestralui:Toast`

| Property | Type |
| --- | --- |
| `burntOptions?` | `Omit<BurntToastOptions, "title" \| "duration" \| "message"> \| undefined` |
| `closeButton?` | `boolean \| undefined` |
| `duration?` | `number \| undefined` |
| `expand?` | `boolean \| undefined` |
| `gap?` | `number \| undefined` |
| `icons?` | `ToastIcons \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `notificationOptions?` | `NotificationOptions \| undefined` |
| `position?` | `ToastPosition \| undefined` |
| `reducedMotion?` | `boolean \| undefined` |
| `ref?` | `Ref<ThestralUIElement> \| undefined` |
| `swipeDirection?` | `SwipeDirection \| undefined` |
| `swipeThreshold?` | `number \| undefined` |
| `toastHeight?` | `number \| undefined` |
| `toasterId?` | `string \| undefined` |
| `visibleToasts?` | `number \| undefined` |
| `children` | `ReactNode` |

## `thestralui/native:Toast.Icon`, `thestralui/toast:Toast.Icon`, `thestralui/unstyled:Toast.Icon`, `thestralui/web:Toast.Icon`, `thestralui:Toast.Icon`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |

## `thestralui/native:Toast.Viewport`, `thestralui/toast:Toast.Viewport`, `thestralui/unstyled:Toast.Viewport`, `thestralui/web:Toast.Viewport`, `thestralui:Toast.Viewport`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `hotkey?` | `string[] \| undefined` |
| `label?` | `string \| undefined` |
| `offset?` | `number \| { top?: number \| undefined; right?: number \| undefined; bottom?: number \| undefined; left?: number \| undefined; } \| undefined` |
| `portalToRoot?` | `boolean \| undefined` |
| `portalZIndex?` | `number \| undefined` |

## `thestralui/native:Toast.Item`, `thestralui/native:ToastItem`, `thestralui/toast:Toast.Item`, `thestralui/toast:ToastItem`, `thestralui/unstyled:Toast.Item`, `thestralui/web:Toast.Item`, `thestralui/web:ToastItem`, `thestralui:Toast.Item`, `thestralui:ToastItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |
| `index` | `number` |
| `toast` | `ToastT` |
| Excluded inherited properties | `children` |

## `thestralui/native:Toast.Title`, `thestralui/native:Toast.Description`, `thestralui/native:ToastDescription`, `thestralui/native:ToastTitle`, `thestralui/toast:Toast.Title`, `thestralui/toast:Toast.Description`, `thestralui/toast:ToastDescription`, `thestralui/toast:ToastTitle`, `thestralui/unstyled:Toast.Title`, `thestralui/unstyled:Toast.Description`, `thestralui/web:Toast.Title`, `thestralui/web:Toast.Description`, `thestralui/web:ToastDescription`, `thestralui/web:ToastTitle`, `thestralui:Toast.Title`, `thestralui:Toast.Description`, `thestralui:ToastDescription`, `thestralui:ToastTitle`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/native:Toast.Close`, `thestralui/native:Toast.Action`, `thestralui/native:ToastAction`, `thestralui/native:ToastClose`, `thestralui/toast:Toast.Close`, `thestralui/toast:Toast.Action`, `thestralui/toast:ToastAction`, `thestralui/toast:ToastClose`, `thestralui/unstyled:Toast.Close`, `thestralui/unstyled:Toast.Action`, `thestralui/web:Toast.Close`, `thestralui/web:Toast.Action`, `thestralui/web:ToastAction`, `thestralui/web:ToastClose`, `thestralui:Toast.Close`, `thestralui:Toast.Action`, `thestralui:ToastAction`, `thestralui:ToastClose`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `thestralui/native:Toast.List`, `thestralui/toast:Toast.List`, `thestralui/unstyled:Toast.List`, `thestralui/web:Toast.List`, `thestralui:Toast.List`

| Property | Type |
| --- | --- |
| `renderItem?` | `((props: ToastItemRenderProps, renderDefault?: ((parts: ToastParts) => ReactNode) \| undefined) => ReactNode) \| undefined` |
