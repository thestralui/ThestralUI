# focus-scope public props

## `thestralui/unstyled:FocusScope`

| Property | Type |
| --- | --- |
| `asChild?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `enabled?` | `boolean \| undefined` |
| `focusOnIdle?` | `number \| boolean \| { min?: number \| undefined; max?: number \| undefined; } \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `noFocus?` | `boolean \| undefined` |
| `onMountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onUnmountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `ref?` | `Ref<HTMLDivElement> \| undefined` |
| `trapped?` | `boolean \| undefined` |

## `thestralui/unstyled:FocusScopeController`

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

## `thestralui/unstyled:FocusScopeControllerProvider`

| Property | Type |
| --- | --- |
| `enabled?` | `boolean \| undefined` |
| `focusOnIdle?` | `number \| boolean \| { min?: number \| undefined; max?: number \| undefined; } \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `noFocus?` | `boolean \| undefined` |
| `onMountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onUnmountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `trapped?` | `boolean \| undefined` |
| `children` | `ReactNode` |
| `scope` | `Scope<FocusScopeControllerContextValue>` |
