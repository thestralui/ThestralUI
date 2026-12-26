# dismissable public props

## `@thestralui/dismissable:Dismissable`

| Property | Type |
| --- | --- |
| `asChild?` | `boolean \| undefined` |
| `branches?` | `Set<HTMLElement> \| undefined` |
| `children?` | `ReactNode` |
| `disableOutsidePointerEvents?` | `boolean \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `onBlurCapture?` | `FocusEventHandler<HTMLElement> \| undefined` |
| `onDismiss?` | `((details: DismissableDismissDetails) => void) \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusCapture?` | `FocusEventHandler<HTMLElement> \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onPointerDownCapture?` | `PointerEventHandler<HTMLElement> \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `ref?` | `Ref<HTMLElement> \| undefined` |

## `@thestralui/dismissable:DismissableBranch`

| Property | Type |
| --- | --- |
| `branches?` | `Set<HTMLElement> \| undefined` |
| `children?` | `ReactNode` |
| `ref?` | `Ref<ThestralUIElement> \| undefined` |
