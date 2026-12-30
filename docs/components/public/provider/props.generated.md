# provider public props

## `thestralui/hooks:ClientOnly`, `thestralui/native:ClientOnly`, `thestralui/styling:ClientOnly`, `thestralui/unstyled:ClientOnly`, `thestralui/web:ClientOnly`, `thestralui:ClientOnly`

| Property | Type |
| --- | --- |
| `enabled?` | `boolean \| undefined` |
| `children` | `ReactNode` |

## `thestralui/hooks:ClientOnlyContext`, `thestralui/hooks:ClientOnlyContext.Provider`, `thestralui/styling:ClientOnlyContext`, `thestralui/styling:ClientOnlyContext.Provider`, `thestralui/unstyled:ClientOnlyContext`, `thestralui/unstyled:ClientOnlyContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `boolean` |

## `thestralui/hooks:ClientOnlyContext.Consumer`, `thestralui/styling:ClientOnlyContext.Consumer`, `thestralui/unstyled:ClientOnlyContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: boolean) => ReactNode` |

## `thestralui/hooks:DirectionProvider`, `thestralui/hooks:Provider`, `thestralui/unstyled:DirectionProvider`, `thestralui/unstyled:Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `dir` | `Direction` |

## `thestralui/hooks:PresenceContext`, `thestralui/hooks:PresenceContext.Provider`, `thestralui/native:PresenceContext`, `thestralui/native:PresenceContext.Provider`, `thestralui/unstyled:PresenceContext`, `thestralui/unstyled:PresenceContext.Provider`, `thestralui/web:PresenceContext`, `thestralui/web:PresenceContext.Provider`, `thestralui:PresenceContext`, `thestralui:PresenceContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `PresenceContextProps \| null` |

## `thestralui/hooks:PresenceContext.Consumer`, `thestralui/native:PresenceContext.Consumer`, `thestralui/unstyled:PresenceContext.Consumer`, `thestralui/web:PresenceContext.Consumer`, `thestralui:PresenceContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: PresenceContextProps \| null) => ReactNode` |

## `thestralui/hooks:ResetPresence`, `thestralui/native:ResetPresence`, `thestralui/unstyled:ResetPresence`, `thestralui/web:ResetPresence`, `thestralui:ResetPresence`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `disable?` | `boolean \| undefined` |
| `disabled?` | `boolean \| undefined` |

## `thestralui/native:ComponentContext`, `thestralui/styling:ComponentContext`, `thestralui/unstyled:ComponentContext`, `thestralui/web:ComponentContext`, `thestralui:ComponentContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `ComponentContextValue` |

## `thestralui/native:ComponentContext.Provider`, `thestralui/styling:ComponentContext.Provider`, `thestralui/unstyled:ComponentContext.Provider`, `thestralui/web:ComponentContext.Provider`, `thestralui:ComponentContext.Provider`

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
| `pressAxis?` | `"column" \| "row" \| undefined` |
| `pressGap?` | `number \| undefined` |
| `scope?` | `string \| undefined` |
| `setParentFocusState?` | `ComponentSetStateShallow \| null \| undefined` |
| `value` | `ComponentContextValue` |

## `thestralui/native:ComponentContext.Consumer`, `thestralui/styling:ComponentContext.Consumer`, `thestralui/unstyled:ComponentContext.Consumer`, `thestralui/web:ComponentContext.Consumer`, `thestralui:ComponentContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: ComponentContextValue) => ReactNode` |

## `thestralui/native:Configuration`, `thestralui/styling:Configuration`, `thestralui/unstyled:Configuration`, `thestralui/web:Configuration`, `thestralui:Configuration`

| Property | Type |
| --- | --- |
| `animationDriver?` | `AnimationDriver \| null \| undefined` |
| `disableSSR?` | `boolean \| undefined` |
| `children` | `ReactNode` |

## `thestralui/native:GroupContext`, `thestralui/native:GroupContext.Provider`, `thestralui/styling:GroupContext`, `thestralui/styling:GroupContext.Provider`, `thestralui/unstyled:GroupContext`, `thestralui/unstyled:GroupContext.Provider`, `thestralui/web:GroupContext`, `thestralui/web:GroupContext.Provider`, `thestralui:GroupContext`, `thestralui:GroupContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `AllGroupContexts \| null` |

## `thestralui/native:GroupContext.Consumer`, `thestralui/styling:GroupContext.Consumer`, `thestralui/unstyled:GroupContext.Consumer`, `thestralui/web:GroupContext.Consumer`, `thestralui:GroupContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: AllGroupContexts \| null) => ReactNode` |

## `thestralui/styling:ThestralUIProvider`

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

## `thestralui/styling:ThestralUIRoot`

| Property | Type |
| --- | --- |
| `isRootRoot?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `ref?` | `Ref<HTMLSpanElement> \| undefined` |
| `style?` | `CSSProperties \| undefined` |
| `children` | `ReactNode` |
| `theme` | `string` |
