# adapt public props

## `thestralui/adapt:Adapt`, `thestralui/native:Adapt`, `thestralui/unstyled:Adapt`, `thestralui/web:Adapt`, `thestralui:Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `thestralui/adapt:Adapt.Contents`, `thestralui/adapt:AdaptContents`, `thestralui/native:Adapt.Contents`, `thestralui/native:AdaptContents`, `thestralui/unstyled:Adapt.Contents`, `thestralui/unstyled:AdaptContents`, `thestralui/web:Adapt.Contents`, `thestralui/web:AdaptContents`, `thestralui:Adapt.Contents`, `thestralui:AdaptContents`

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/adapt:AdaptCapabilities`, `thestralui/native:AdaptCapabilities`, `thestralui/unstyled:AdaptCapabilities`, `thestralui/web:AdaptCapabilities`, `thestralui:AdaptCapabilities`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `dismiss?` | `boolean \| undefined` |
| `overlay?` | `boolean \| undefined` |
| `scroll?` | `boolean \| undefined` |

## `thestralui/adapt:AdaptContext`, `thestralui/native:AdaptContext`, `thestralui/unstyled:AdaptContext`, `thestralui/web:AdaptContext`, `thestralui:AdaptContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `AdaptParentContextI` |

## `thestralui/adapt:AdaptContext.Provider`, `thestralui/native:AdaptContext.Provider`, `thestralui/unstyled:AdaptContext.Provider`, `thestralui/web:AdaptContext.Provider`, `thestralui:AdaptContext.Provider`

| Property | Type |
| --- | --- |
| `Contents?` | `Component \| undefined` |
| `active?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `handoff?` | `AdaptTargetHandoff \| undefined` |
| `lastScope?` | `string \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `portalName?` | `string \| undefined` |
| `registerContents?` | `(() => void) \| undefined` |
| `registerRenderCallback?` | `(() => void) \| undefined` |
| `registerTarget?` | `(() => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `scopeName?` | `string \| undefined` |
| `setAdaptConfig?` | `((config: AdaptConfig \| null) => void) \| undefined` |
| `slot?` | `AdaptSlotStore \| null \| undefined` |
| `state?` | `unknown` |
| `targetFullyHidden?` | `boolean \| undefined` |
| `unregisterContents?` | `(() => void) \| undefined` |
| `unregisterRenderCallback?` | `(() => void) \| undefined` |
| `unregisterTarget?` | `(() => void) \| undefined` |
| `value` | `AdaptParentContextI` |

## `thestralui/adapt:AdaptContext.Consumer`, `thestralui/native:AdaptContext.Consumer`, `thestralui/unstyled:AdaptContext.Consumer`, `thestralui/web:AdaptContext.Consumer`, `thestralui:AdaptContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: AdaptParentContextI) => ReactNode` |

## `thestralui/adapt:AdaptParent`, `thestralui/native:AdaptParent`, `thestralui/unstyled:AdaptParent`, `thestralui/web:AdaptParent`, `thestralui:AdaptParent`

| Property | Type |
| --- | --- |
| `Contents?` | `Component \| undefined` |
| `adaptChildren?` | `ReactNode` |
| `children?` | `ReactNode` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `state?` | `unknown` |
| `scope` | `string` |

## `thestralui/adapt:AdaptPortalContents`, `thestralui/native:AdaptPortalContents`, `thestralui/unstyled:AdaptPortalContents`, `thestralui/web:AdaptPortalContents`, `thestralui:AdaptPortalContents`

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `children` | `ReactNode` |

## `thestralui/adapt:ProvideAdaptContext`, `thestralui/native:ProvideAdaptContext`, `thestralui/unstyled:ProvideAdaptContext`, `thestralui/web:ProvideAdaptContext`, `thestralui:ProvideAdaptContext`

| Property | Type |
| --- | --- |
| `lastScope?` | `string \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `portalName?` | `string \| undefined` |
| `state?` | `unknown` |
| `Contents` | `Component` |
| `active` | `boolean` |
| `children` | `ReactNode` |
| `handoff` | `AdaptTargetHandoff` |
| `registerContents` | `() => void` |
| `registerRenderCallback` | `() => void` |
| `registerTarget` | `() => void` |
| `scopeName` | `string` |
| `setAdaptConfig` | `(config: AdaptConfig \| null) => void` |
| `slot` | `AdaptSlotStore \| null` |
| `targetFullyHidden` | `boolean` |
| `unregisterContents` | `() => void` |
| `unregisterRenderCallback` | `() => void` |
| `unregisterTarget` | `() => void` |
