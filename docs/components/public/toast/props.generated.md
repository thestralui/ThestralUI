# toast public props

## `@thestralui/toast:Toast`, `@thestralui/ui:Toast`, `thestralui:Toast`

| Property | Type |
| --- | --- |
| `burntOptions?` | `Omit<BurntToastOptions, "title" \| "message" \| "duration"> \| undefined` |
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

## `@thestralui/toast:Toast.Viewport`, `@thestralui/ui:Toast.Viewport`, `thestralui:Toast.Viewport`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `hotkey?` | `string[] \| undefined` |
| `label?` | `string \| undefined` |
| `offset?` | `number \| { top?: number \| undefined; right?: number \| undefined; bottom?: number \| undefined; left?: number \| undefined; } \| undefined` |
| `portalToRoot?` | `boolean \| undefined` |
| `portalZIndex?` | `number \| undefined` |

## `@thestralui/toast:Toast.List`, `@thestralui/ui:Toast.List`, `thestralui:Toast.List`

| Property | Type |
| --- | --- |
| `renderItem?` | `((props: ToastItemRenderProps, renderDefault?: ((parts: ToastParts) => ReactNode) \| undefined) => ReactNode) \| undefined` |

## `@thestralui/toast:Toast.Item`, `@thestralui/ui:Toast.Item`, `thestralui:Toast.Item`, `thestralui:ToastItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |
| `index` | `number` |
| `toast` | `ToastT` |
| Excluded inherited properties | `children` |

## `@thestralui/toast:Toast.Title`, `@thestralui/toast:Toast.Description`, `@thestralui/ui:Toast.Title`, `@thestralui/ui:Toast.Description`, `thestralui:Toast.Title`, `thestralui:Toast.Description`, `thestralui:ToastDescription`, `thestralui:ToastTitle`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `@thestralui/toast:Toast.Close`, `@thestralui/toast:Toast.Action`, `@thestralui/ui:Toast.Close`, `@thestralui/ui:Toast.Action`, `thestralui:Toast.Close`, `thestralui:Toast.Action`, `thestralui:ToastAction`, `thestralui:ToastClose`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `@thestralui/toast:Toast.Icon`, `@thestralui/ui:Toast.Icon`, `thestralui:Toast.Icon`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
