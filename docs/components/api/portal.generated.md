# portal public props

## `@thestralui/portal:Portal`, `@thestralui/ui:Portal`, `thestralui:Portal`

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

## `@thestralui/portal:PortalHost`, `@thestralui/ui:PortalHost`, `thestralui:PortalHost`

| Property | Type |
| --- | --- |
| `forwardProps?` | `Record<string, any> \| undefined` |
| `render?` | `((children: ReactNode) => ReactElement<unknown, string \| JSXElementConstructor<any>>) \| undefined` |
| `name` | `string` |

## `@thestralui/portal:PortalItem`, `@thestralui/ui:PortalItem`, `thestralui:PortalItem`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode \| ReactNode[]` |
| `handleOnMount?` | `((mount: () => void) => void) \| undefined` |
| `handleOnUnmount?` | `((unmount: () => void) => void) \| undefined` |
| `handleOnUpdate?` | `((update: () => void) => void) \| undefined` |
| `hostName?` | `string \| undefined` |
| `name?` | `string \| undefined` |
| `passThrough?` | `boolean \| undefined` |

## `@thestralui/portal:PortalProvider`, `@thestralui/ui:PortalProvider`, `thestralui:PortalProvider`

| Property | Type |
| --- | --- |
| `rootHostName?` | `string \| undefined` |
| `shouldAddRootHost?` | `boolean \| undefined` |
| `children` | `ReactNode \| ReactNode[]` |
