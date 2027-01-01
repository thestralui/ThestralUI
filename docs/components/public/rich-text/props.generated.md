# rich-text public props

## `thestralui/rich-text:RichTextEditor`

| Property | Type |
| --- | --- |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `defaultValue?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `labels?` | `Partial<Record<"toolbar" \| "url" \| "apply" \| "cancel" \| RichCommand \| "remove" \| "invalidLink", string>> \| undefined` |
| `locale?` | `string \| undefined` |
| `name?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onBlur?` | `(() => void) \| undefined` |
| `onFocus?` | `(() => void) \| undefined` |
| `onValueChange?` | `((next: string) => void) \| undefined` |
| `placeholder?` | `string \| undefined` |
| `readOnly?` | `boolean \| undefined` |
| `required?` | `boolean \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `value?` | `string \| undefined` |
| `label` | `string` |

## `thestralui/rich-text:RichTextViewer`, `thestralui/rich-text/viewer:RichTextViewer`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `locale?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `value` | `string` |
