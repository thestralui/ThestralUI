# provider public props

## `@thestralui/animate-presence:PresenceContext`, `@thestralui/animate-presence:PresenceContext.Provider`, `@thestralui/ui:PresenceContext`, `@thestralui/ui:PresenceContext.Provider`, `thestralui:PresenceContext`, `thestralui:PresenceContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PresenceContextProps \| null` |

## `@thestralui/animate-presence:PresenceContext.Consumer`, `@thestralui/ui:PresenceContext.Consumer`, `thestralui:PresenceContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PresenceContextProps \| null) => ReactNode` |

## `@thestralui/animate-presence:ResetPresence`, `@thestralui/ui:ResetPresence`, `thestralui:ResetPresence`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `disable?` | `boolean \| undefined` |
| `disabled?` | `boolean \| undefined` |

## `@thestralui/core:ClientOnly`, `@thestralui/ui:ClientOnly`, `thestralui:ClientOnly`

| Property | Type |
| --- | --- |
| `enabled?` | `boolean \| undefined` |
| `children` | `ReactNode` |

## `@thestralui/core:ClientOnlyContext`, `@thestralui/core:ClientOnlyContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `boolean` |

## `@thestralui/core:ClientOnlyContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: boolean) => ReactNode` |

## `@thestralui/core:ComponentContext`, `@thestralui/ui:ComponentContext`, `thestralui:ComponentContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `ComponentContextValue` |

## `@thestralui/core:ComponentContext.Provider`, `@thestralui/ui:ComponentContext.Provider`, `thestralui:ComponentContext.Provider`

| Property | Type |
| --- | --- |
| `androidMenuHold?` | `(RefObject<boolean> & { resolve?: ((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, childHoldDelay?: number \| undefined) => void) \| undefined; cancel?: (() => void) \| undefined; }) \| undefined` |
| `animatedText?` | `AnimatedTextChannel \| null \| undefined` |
| `animationDriver?` | `AnimationDriver<AnimationConfig> \| null \| undefined` |
| `children?` | `ReactNode` |
| `disableSSR?` | `boolean \| undefined` |
| `fieldsetDisabled?` | `boolean \| undefined` |
| `inText?` | `boolean \| undefined` |
| `insets?` | `{ top: number; right: number; bottom: number; left: number; } \| null \| undefined` |
| `language?` | `Partial<{ [x: string]: FontLanguages; }> \| null \| undefined` |
| `largeText?` | `boolean \| undefined` |
| `nativeOverlayRoot?` | `RefObject<ThestralUIElement \| null> \| undefined` |
| `parentFontSize?` | `number \| undefined` |
| `parentLineHeight?` | `` number \| "normal" \| `${number}px` \| undefined `` |
| `pressAxis?` | `"row" \| "column" \| undefined` |
| `pressGap?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `setParentFocusState?` | `ComponentSetStateShallow \| null \| undefined` |
| `value` | `ComponentContextValue` |

## `@thestralui/core:ComponentContext.Consumer`, `@thestralui/ui:ComponentContext.Consumer`, `thestralui:ComponentContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: ComponentContextValue) => ReactNode` |

## `@thestralui/core:Configuration`, `@thestralui/ui:Configuration`, `thestralui:Configuration`

| Property | Type |
| --- | --- |
| `animationDriver?` | `AnimationDriver \| null \| undefined` |
| `disableSSR?` | `boolean \| undefined` |
| `children` | `ReactNode` |

## `@thestralui/core:GroupContext`, `@thestralui/core:GroupContext.Provider`, `@thestralui/ui:GroupContext`, `@thestralui/ui:GroupContext.Provider`, `thestralui:GroupContext`, `thestralui:GroupContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `AllGroupContexts \| null` |

## `@thestralui/core:GroupContext.Consumer`, `@thestralui/ui:GroupContext.Consumer`, `thestralui:GroupContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: AllGroupContexts \| null) => ReactNode` |

## `@thestralui/core:ThestralUIProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `className?` | `string \| undefined` |
| `config?` | `undefined` |
| `defaultTheme?` | `string \| null \| undefined` |
| `disableInjectCSS?` | `boolean \| undefined` |
| `insets?` | `{ top: number; right: number; bottom: number; left: number; } \| undefined` |
| `isSubtreeRoot?` | `boolean \| undefined` |
| `children` | `ReactNode` |
| `config` | `ThestralUIInternalConfig<GenericTokens, GenericThemes, GenericShorthands, GenericMedia, GenericAnimations, GenericFonts, GenericThestralUISettings, GenericSizing, string>` |

## `@thestralui/core:ThestralUIRoot`

| Property | Type |
| --- | --- |
| `isRootRoot?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `ref?` | `Ref<HTMLSpanElement> \| undefined` |
| `style?` | `CSSProperties \| undefined` |
| `children` | `ReactNode` |
| `theme` | `string` |
