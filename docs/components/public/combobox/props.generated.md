# combobox public props

## `thestralui/combobox:Combobox`

| Property | Type |
| --- | --- |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `autoFocus?` | `boolean \| undefined` |
| `defaultOpen?` | `boolean \| undefined` |
| `defaultQuery?` | `string \| undefined` |
| `defaultValue?` | `string \| undefined or string[] \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `emptyText?` | `string \| undefined` |
| `error?` | `string \| undefined` |
| `filter?` | `"local" \| "manual" \| undefined` |
| `id?` | `string \| undefined` |
| `loading?` | `boolean \| undefined` |
| `locale?` | `string \| undefined` |
| `multiple?` | `false \| undefined` |
| `name?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onActiveChange?` | `((value: string \| null) => void) \| undefined` |
| `onBlur?` | `(() => void) \| undefined` |
| `onEndReached?` | `(() => void) \| undefined` |
| `onFocus?` | `(() => void) \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onQueryChange?` | `((query: string) => void) \| undefined` |
| `onValueChange?` | `((next: string) => void) \| undefined or ((next: string[]) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `placeholder?` | `string \| undefined` |
| `presentation?` | `"auto" \| "inline" \| undefined` |
| `query?` | `string \| undefined` |
| `readOnly?` | `boolean \| undefined` |
| `required?` | `boolean \| undefined` |
| `selectedLabel?` | `((value: string) => string) \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `value?` | `string \| undefined or string[] \| undefined` |
| `label` | `string` |
| `multiple` | `true` |
| `options` | `readonly Suggestion[]` |
