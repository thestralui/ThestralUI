# reorderable-list public props

## `thestralui/reorderable-list:ReorderableList`

| Property | Type |
| --- | --- |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `defaultValue?` | `readonly string[] \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `emptyText?` | `string \| undefined` |
| `error?` | `string \| undefined` |
| `id?` | `string \| undefined` |
| `loading?` | `boolean \| undefined` |
| `locale?` | `string \| undefined` |
| `name?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onBlur?` | `(() => void) \| undefined` |
| `onFocus?` | `(() => void) \| undefined` |
| `onMove?` | `((id: string, from: number, to: number) => void) \| undefined` |
| `onValueChange?` | `((next: readonly string[]) => void) \| undefined` |
| `readOnly?` | `boolean \| undefined` |
| `required?` | `boolean \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `value?` | `readonly string[] \| undefined` |
| `getKey` | `(item: T) => string` |
| `getLabel` | `(item: T) => string` |
| `items` | `readonly T[]` |
| `label` | `string` |
| `renderItem` | `(item: T, index: number) => ReactNode` |
