# data-table public props

## `thestralui/data-table:DataTable`

| Property | Type |
| --- | --- |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `defaultPage?` | `number \| undefined` |
| `defaultSort?` | `Sort \| null \| undefined` |
| `defaultValue?` | `string \| null \| undefined or string[] \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `emptyText?` | `string \| undefined` |
| `error?` | `string \| undefined` |
| `id?` | `string \| undefined` |
| `isRowDisabled?` | `((row: T) => boolean) \| undefined` |
| `loading?` | `boolean \| undefined` |
| `locale?` | `string \| undefined` |
| `manual?` | `false \| undefined` |
| `name?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onBlur?` | `(() => void) \| undefined` |
| `onFocus?` | `(() => void) \| undefined` |
| `onPageChange?` | `((page: number) => void) \| undefined` |
| `onSortChange?` | `((next: Sort \| null) => void) \| undefined` |
| `onValueChange?` | `((next: string \| null) => void) \| undefined or ((next: string[]) => void) \| undefined` |
| `page?` | `number \| undefined` |
| `pageSize?` | `number \| undefined` |
| `readOnly?` | `boolean \| undefined` |
| `required?` | `boolean \| undefined` |
| `rowCount?` | `undefined` |
| `selection?` | `"none" \| undefined` |
| `sort?` | `Sort \| null \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `value?` | `string \| null \| undefined or string[] \| undefined` |
| `columns` | `readonly Column<T>[]` |
| `getRowId` | `(row: T) => string` |
| `getRowLabel` | `(row: T) => string` |
| `label` | `string` |
| `manual` | `true` |
| `rowCount` | `number` |
| `rows` | `readonly T[]` |
| `selection` | `"multiple" or "single"` |
