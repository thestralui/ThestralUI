# carousel public props

## `thestralui/carousel:Carousel`

| Property | Type |
| --- | --- |
| `defaultPage?` | `number \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `emptyText?` | `string \| undefined` |
| `error?` | `string \| undefined` |
| `loading?` | `boolean \| undefined` |
| `locale?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onPageChange?` | `((page: number) => void) \| undefined` |
| `page?` | `number \| undefined` |
| `showIndicator?` | `boolean \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `getKey` | `(item: T) => string` |
| `getLabel` | `(item: T, index: number) => string` |
| `items` | `readonly T[]` |
| `label` | `string` |
| `renderItem` | `(item: T, index: number) => ReactNode` |
