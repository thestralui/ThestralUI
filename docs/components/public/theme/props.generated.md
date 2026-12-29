# theme public props

## `thestralui/native:FontLanguage`, `thestralui/styling:FontLanguage`, `thestralui/unstyled:FontLanguage`, `thestralui/web:FontLanguage`, `thestralui:FontLanguage`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |

## `thestralui/native:Theme`, `thestralui/styling:Theme`, `thestralui/unstyled:Theme`, `thestralui/web:Theme`, `thestralui:Theme`

| Property | Type |
| --- | --- |
| `_outerTheme?` | `string \| null \| undefined` |
| `_themeUpdate?` | `ThemeUpdateState \| undefined` |
| `children?` | `ReactNode` |
| `className?` | `string \| undefined` |
| `contain?` | `boolean \| undefined` |
| `debug?` | `DebugProp \| undefined` |
| `deopt?` | `boolean \| undefined` |
| `disable?` | `boolean \| undefined` |
| `forceClassName?` | `boolean \| undefined` |
| `name?` | `string \| null \| undefined` |
| `nativeUpdate?` | `((next: ThemeState) => boolean) \| undefined` |
| `needsUpdate?` | `(() => boolean) \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `ref?` | `Ref<unknown> \| undefined` |
| `shallow?` | `boolean \| undefined` |

## `thestralui/native:ThemeUpdate`, `thestralui/web:ThemeUpdate`, `thestralui:ThemeUpdate`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `ref?` | `Ref<unknown> \| undefined` |

## `thestralui/styling:ThemeProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `className?` | `string \| undefined` |
| `isSubtreeRoot?` | `boolean \| undefined` |
| `defaultTheme` | `string \| null \| undefined` |

## `thestralui/theme-persistence:ThemeProvider`

| Property | Type |
| --- | --- |
| `attribute?` | `string \| undefined` |
| `children?` | `ReactNode` |
| `defaultTheme?` | `string \| undefined` |
| `disableTransitionOnChange?` | `boolean \| undefined` |
| `enableColorScheme?` | `boolean \| undefined` |
| `enableSystem?` | `boolean \| undefined` |
| `forcedTheme?` | `string \| undefined` |
| `onChangeTheme?` | `((name: string) => void) \| undefined` |
| `renderScript?` | `RenderScript \| undefined` |
| `storageKey?` | `string \| undefined` |
| `systemTheme?` | `string \| undefined` |
| `themes?` | `string[] \| undefined` |
| `value?` | `ValueObject \| undefined` |

## `thestralui/theme-persistence:ThemeSettingContext`, `thestralui/theme-persistence:ThemeSettingContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `UseThemeProps` |

## `thestralui/theme-persistence:ThemeSettingContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: UseThemeProps) => ReactNode` |
