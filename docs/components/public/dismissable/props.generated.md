# dismissable public props

## `thestralui/unstyled:Dismissable`

| Property | Type |
| --- | --- |
| `asChild?` | `boolean \| undefined` |
| `branches?` | `Set<HTMLSpanElement> \| undefined` |
| `children?` | `ReactNode` |
| `disableOutsidePointerEvents?` | `boolean \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `onBlurCapture?` | `FocusEventHandler<HTMLSpanElement> \| undefined` |
| `onDismiss?` | `((details: DismissableDismissDetails) => void) \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusCapture?` | `FocusEventHandler<HTMLSpanElement> \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onPointerDownCapture?` | `PointerEventHandler<HTMLSpanElement> \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `ref?` | `Ref<HTMLSpanElement> \| undefined` |

## `thestralui/unstyled:DismissableBranch`

| Property | Type |
| --- | --- |
| `branches?` | `Set<HTMLSpanElement> \| undefined` |
| `children?` | `ReactNode` |
| `ref?` | `Ref<ThestralUIElement> \| undefined` |
