# chip public props

## `thestralui/native:Chip`, `thestralui/web:Chip`, `thestralui:Chip`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `defaultSelected?` | `boolean \| undefined` |
| `dir?` | `"ltr" \| "rtl" \| undefined` |
| `disclosure?` | `boolean \| undefined` |
| `icon?` | `ReactNode` |
| `messages?` | `{ removeLabel?: ((name?: string \| number \| undefined) => string) \| undefined; removeMark?: ReactNode; } \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `onRemove?` | `(() => void) \| undefined` |
| `onSelectedChange?` | `((selected: boolean) => void) \| undefined` |
| `removeLabel?` | `string \| undefined` |
| `selected?` | `boolean \| undefined` |
| `size?` | `ComponentSize \| undefined` |
| `systemImage?` | `string \| undefined` |
| `trailingIcon?` | `ReactNode` |
| `value?` | `string \| undefined` |

## `thestralui/native:TagGroup`, `thestralui/web:TagGroup`, `thestralui:TagGroup`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `defaultValue?` | `string \| undefined or string[] \| undefined` |
| `dir?` | `"ltr" \| "rtl" \| undefined` |
| `onRemove?` | `((value: string) => void) \| undefined` |
| `onValueChange?` | `((value: string) => void) \| undefined or ((value: string[]) => void) \| undefined` |
| `size?` | `ComponentSize \| undefined` |
| `type?` | `"multiple" \| undefined` |
| `value?` | `string \| undefined or string[] \| undefined` |
| `type` | `"single"` |
