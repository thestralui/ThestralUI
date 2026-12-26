# adapt public props

## `@thestralui/adapt:Adapt`, `@thestralui/ui:Adapt`, `thestralui:Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `@thestralui/adapt:Adapt.Contents`, `@thestralui/adapt:AdaptContents`, `@thestralui/ui:Adapt.Contents`, `@thestralui/ui:AdaptContents`, `thestralui:Adapt.Contents`, `thestralui:AdaptContents`

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/adapt:AdaptCapabilities`, `@thestralui/ui:AdaptCapabilities`, `thestralui:AdaptCapabilities`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `dismiss?` | `boolean \| undefined` |
| `overlay?` | `boolean \| undefined` |
| `scroll?` | `boolean \| undefined` |

## `@thestralui/adapt:AdaptContext`, `@thestralui/ui:AdaptContext`, `thestralui:AdaptContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `AdaptParentContextI` |

## `@thestralui/adapt:AdaptContext.Provider`, `@thestralui/ui:AdaptContext.Provider`, `thestralui:AdaptContext.Provider`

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

## `@thestralui/adapt:AdaptContext.Consumer`, `@thestralui/ui:AdaptContext.Consumer`, `thestralui:AdaptContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: AdaptParentContextI) => ReactNode` |

## `@thestralui/adapt:AdaptParent`, `@thestralui/ui:AdaptParent`, `thestralui:AdaptParent`

| Property | Type |
| --- | --- |
| `Contents?` | `Component \| undefined` |
| `adaptChildren?` | `ReactNode` |
| `children?` | `ReactNode` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `state?` | `unknown` |
| `scope` | `string` |

## `@thestralui/adapt:AdaptPortalContents`, `@thestralui/ui:AdaptPortalContents`, `thestralui:AdaptPortalContents`

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `children` | `ReactNode` |

## `@thestralui/adapt:ProvideAdaptContext`, `@thestralui/ui:ProvideAdaptContext`, `thestralui:ProvideAdaptContext`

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
