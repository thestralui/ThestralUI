# portal public props

## `thestralui/native:NativePortal`

| Property | Type |
| --- | --- |
| `hostName?` | `string \| undefined` |
| `children` | `ReactNode` |

## `thestralui/native:NativePortalHost`

| Property | Type |
| --- | --- |
| `fill?` | `boolean \| undefined` |
| `name` | `string` |

## `thestralui/native:NativePortalProvider`

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |

## `thestralui/native:Portal`, `thestralui/unstyled:Portal`, `thestralui/web:Portal`, `thestralui:Portal`

| Property | Type |
| --- | --- |
| `accessibilityElementsHidden?` | `boolean \| undefined` |
| `accessibilityViewIsModal?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `hidden?` | `boolean \| undefined` |
| `onRequestClose?` | `(() => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `stackZIndex?` | `StackZIndexProp \| undefined` |
| `style?` | `CSSProperties \| undefined` |
| `zIndex?` | `FlatStyleValue<"unset" \| GetThemeValueForKey<"zIndex"> \| undefined>` |

## `thestralui/native:PortalHost`, `thestralui/unstyled:PortalHost`, `thestralui/web:PortalHost`, `thestralui:PortalHost`

| Property | Type |
| --- | --- |
| `forwardProps?` | `Record<string, any> \| undefined` |
| `render?` | `((children: ReactNode) => ReactElement<unknown, string \| JSXElementConstructor<any>>) \| undefined` |
| `name` | `string` |

## `thestralui/native:PortalItem`, `thestralui/unstyled:PortalItem`, `thestralui/web:PortalItem`, `thestralui:PortalItem`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode \| ReactNode[]` |
| `handleOnMount?` | `((mount: () => void) => void) \| undefined` |
| `handleOnUnmount?` | `((unmount: () => void) => void) \| undefined` |
| `handleOnUpdate?` | `((update: () => void) => void) \| undefined` |
| `hostName?` | `string \| undefined` |
| `name?` | `string \| undefined` |
| `passThrough?` | `boolean \| undefined` |

## `thestralui/native:PortalProvider`, `thestralui/unstyled:PortalProvider`, `thestralui/web:PortalProvider`, `thestralui:PortalProvider`

| Property | Type |
| --- | --- |
| `rootHostName?` | `string \| undefined` |
| `shouldAddRootHost?` | `boolean \| undefined` |
| `children` | `ReactNode \| ReactNode[]` |
