# glass public props

## `thestralui/glass/action:ActionPresentationProvider`, `thestralui/glass/same-style:ActionPresentationProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |

## `thestralui/glass/action:ContextMenu`, `thestralui/glass/same-style:ContextMenu`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| undefined` |
| `commitLabel?` | `string \| undefined` |
| `onCommit?` | `(() => void) \| undefined` |
| `preview?` | `ReactNode` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `children` | `ReactNode` |
| `items` | `readonly MenuItem[]` |

## `thestralui/glass/action:EditMenu`, `thestralui/glass/same-style:EditMenu`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| undefined` |
| `copyLabel?` | `string \| undefined` |
| `selectedText?` | `string \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `children` | `ReactNode` |
| `items` | `readonly MenuItem[]` |

## `thestralui/glass/action:GlassButton`, `thestralui/glass/native-button:GlassButton`, `thestralui/glass/same-style:GlassButton`, `thestralui/native:GlassButton`, `thestralui/web:GlassButton`, `thestralui:GlassButton`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `aria-pressed?` | `boolean \| undefined` |
| `buttonVariant?` | `"filled" \| "bordered" \| "destructive" \| "glass" \| "plain" \| "tinted" \| undefined` |
| `compactHeight?` | `number \| undefined` |
| `compactWidth?` | `number \| undefined` |
| `contentSizeCategory?` | `"accessibilityExtraExtraExtraLarge" \| undefined` |
| `disabledForegroundColor?` | `Color \| undefined` |
| `filled?` | `boolean \| undefined` |
| `filterChip?` | `boolean \| undefined` |
| `foregroundColor?` | `Color \| undefined` |
| `highlightedTint?` | `Color \| undefined` |
| `imagePlacement?` | `"top" \| "leading" \| "trailing" \| undefined` |
| `leadingSystemImage?` | `string \| undefined` |
| `matchRowHeight?` | `boolean \| undefined` |
| `materialAppearance?` | `"dark" \| "light" \| undefined` |
| `menu?` | `readonly MenuItem[] \| undefined` |
| `menuSelection?` | `"single" \| undefined` |
| `menuTrigger?` | `"press" \| "longPress" \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `onMenuOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onPress?` | `(() => void) \| undefined` |
| `opaqueTint?` | `string \| undefined` |
| `prominent?` | `boolean \| undefined` |
| `shape?` | `"circle" \| "capsule" \| "roundedRectangle" \| undefined` |
| `size?` | `"sm" \| "md" \| "lg" \| "xs" \| "xl" \| undefined` |
| `surface?` | `Color \| undefined` |
| `symbolEffect?` | `SymbolEffect \| undefined` |
| `systemImage?` | `string \| undefined` |
| `systemImageColor?` | `Color \| undefined` |
| `systemImageSize?` | `number \| undefined` |
| `tint?` | `Color \| undefined` |
| `title?` | `string \| undefined` |
| `titleUnderline?` | `"dotted" \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| Excluded inherited properties | `onClick`, `onLongPress`, `onPressIn`, `onPressOut` |

## `thestralui/glass/action:PopUpButton`, `thestralui/glass/same-style:PopUpButton`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `aria-pressed?` | `boolean \| undefined` |
| `buttonVariant?` | `"filled" \| "bordered" \| "destructive" \| "glass" \| "plain" \| "tinted" \| undefined` |
| `compactHeight?` | `number \| undefined` |
| `compactWidth?` | `number \| undefined` |
| `contentSizeCategory?` | `"accessibilityExtraExtraExtraLarge" \| undefined` |
| `disabledForegroundColor?` | `Color \| undefined` |
| `filled?` | `boolean \| undefined` |
| `filterChip?` | `boolean \| undefined` |
| `foregroundColor?` | `Color \| undefined` |
| `highlightedTint?` | `Color \| undefined` |
| `imagePlacement?` | `"top" \| "leading" \| "trailing" \| undefined` |
| `leadingSystemImage?` | `string \| undefined` |
| `matchRowHeight?` | `boolean \| undefined` |
| `materialAppearance?` | `"dark" \| "light" \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `onMenuOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onPress?` | `(() => void) \| undefined` |
| `opaqueTint?` | `string \| undefined` |
| `prominent?` | `boolean \| undefined` |
| `shape?` | `"circle" \| "capsule" \| "roundedRectangle" \| undefined` |
| `size?` | `"sm" \| "md" \| "lg" \| "xs" \| "xl" \| undefined` |
| `surface?` | `Color \| undefined` |
| `symbolEffect?` | `SymbolEffect \| undefined` |
| `systemImage?` | `string \| undefined` |
| `systemImageColor?` | `Color \| undefined` |
| `systemImageSize?` | `number \| undefined` |
| `tint?` | `Color \| undefined` |
| `title?` | `string \| undefined` |
| `titleUnderline?` | `"dotted" \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `onValueChange` | `(value: string) => void` |
| `options` | `readonly PopUpOption[]` |
| `value` | `string` |
| Excluded inherited properties | `onClick`, `onLongPress`, `onPressIn`, `onPressOut` |

## `thestralui/glass/action:PullDownButton`, `thestralui/glass/same-style:PullDownButton`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `aria-pressed?` | `boolean \| undefined` |
| `buttonVariant?` | `"filled" \| "bordered" \| "destructive" \| "glass" \| "plain" \| "tinted" \| undefined` |
| `compactHeight?` | `number \| undefined` |
| `compactWidth?` | `number \| undefined` |
| `contentSizeCategory?` | `"accessibilityExtraExtraExtraLarge" \| undefined` |
| `disabledForegroundColor?` | `Color \| undefined` |
| `filled?` | `boolean \| undefined` |
| `filterChip?` | `boolean \| undefined` |
| `foregroundColor?` | `Color \| undefined` |
| `highlightedTint?` | `Color \| undefined` |
| `imagePlacement?` | `"top" \| "leading" \| "trailing" \| undefined` |
| `leadingSystemImage?` | `string \| undefined` |
| `matchRowHeight?` | `boolean \| undefined` |
| `materialAppearance?` | `"dark" \| "light" \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `onMenuOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onPress?` | `(() => void) \| undefined` |
| `opaqueTint?` | `string \| undefined` |
| `prominent?` | `boolean \| undefined` |
| `shape?` | `"circle" \| "capsule" \| "roundedRectangle" \| undefined` |
| `size?` | `"sm" \| "md" \| "lg" \| "xs" \| "xl" \| undefined` |
| `surface?` | `Color \| undefined` |
| `symbolEffect?` | `SymbolEffect \| undefined` |
| `systemImage?` | `string \| undefined` |
| `systemImageColor?` | `Color \| undefined` |
| `systemImageSize?` | `number \| undefined` |
| `tint?` | `Color \| undefined` |
| `title?` | `string \| undefined` |
| `titleUnderline?` | `"dotted" \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `items` | `readonly MenuItem[]` |
| Excluded inherited properties | `onClick`, `onLongPress`, `onPressIn`, `onPressOut` |

## `thestralui/glass/action:SelectableText`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `children` | `string` |
| Excluded inherited properties | `children`, `ref`, `render` |

## `thestralui/glass/action:SystemFilterChip`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `aria-pressed?` | `boolean \| undefined` |
| `buttonVariant?` | `"filled" \| "bordered" \| "destructive" \| "glass" \| "plain" \| "tinted" \| undefined` |
| `compactHeight?` | `number \| undefined` |
| `compactWidth?` | `number \| undefined` |
| `contentSizeCategory?` | `"accessibilityExtraExtraExtraLarge" \| undefined` |
| `disabledForegroundColor?` | `Color \| undefined` |
| `disclosure?` | `boolean \| undefined` |
| `filled?` | `boolean \| undefined` |
| `filterChip?` | `boolean \| undefined` |
| `foregroundColor?` | `Color \| undefined` |
| `highlightedTint?` | `Color \| undefined` |
| `imagePlacement?` | `"top" \| "leading" \| "trailing" \| undefined` |
| `leadingSystemImage?` | `string \| undefined` |
| `matchRowHeight?` | `boolean \| undefined` |
| `materialAppearance?` | `"dark" \| "light" \| undefined` |
| `menu?` | `readonly MenuItem[] \| undefined` |
| `menuSelection?` | `"single" \| undefined` |
| `menuTrigger?` | `"press" \| "longPress" \| undefined` |
| `onMenuOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onPress?` | `(() => void) \| undefined` |
| `opaqueTint?` | `string \| undefined` |
| `prominent?` | `boolean \| undefined` |
| `shape?` | `"circle" \| "capsule" \| "roundedRectangle" \| undefined` |
| `size?` | `"sm" \| "md" \| "lg" \| "xs" \| "xl" \| undefined` |
| `surface?` | `Color \| undefined` |
| `symbolEffect?` | `SymbolEffect \| undefined` |
| `systemImage?` | `string \| undefined` |
| `systemImageColor?` | `Color \| undefined` |
| `systemImageSize?` | `number \| undefined` |
| `tint?` | `Color \| undefined` |
| `titleUnderline?` | `"dotted" \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `title` | `string` |
| Excluded inherited properties | `onClick`, `onLongPress`, `onPressIn`, `onPressOut` |

## `thestralui/glass/native:CardInteraction`

| Property | Type |
| --- | --- |
| `onDragChange?` | `((dragging: boolean) => void) \| undefined` |
| `onDrop?` | `((value: string) => void) \| undefined` |
| `testID?` | `string \| undefined` |
| `value?` | `string \| undefined` |
| `children` | `ReactNode` |

## `thestralui/glass/native:Chart`

| Property | Type |
| --- | --- |
| `color?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `domain?` | `readonly [number, number] \| undefined` |
| `height?` | `number \| undefined` |
| `locale?` | `string \| undefined` |
| `summary?` | `string \| undefined` |
| `testID?` | `string \| undefined` |
| `yAxisPosition?` | `"leading" \| "trailing" \| undefined` |
| `data` | `readonly ChartDatum[]` |
| `label` | `string` |
| `mark` | `ChartMark` |
| `xAxisLabel` | `string` |
| `yAxisLabel` | `string` |

## `thestralui/glass/native:CommandScope`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `commands` | `readonly AppCommand[]` |

## `thestralui/glass/native:Gauge`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `testID?` | `string \| undefined` |
| `tint?` | `string \| undefined` |
| `valueLabel?` | `string \| undefined` |
| `variant?` | `"circular" \| "linear" \| "capacity" \| undefined` |
| `label` | `string` |
| `value` | `number` |

## `thestralui/glass/native:GaugeGroup`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `minHeight?` | `number \| undefined` |
| `testID?` | `string \| undefined` |
| `tint?` | `string \| undefined` |
| `readings` | `readonly Omit<GaugeProps, "direction" \| "tint">[]` |
| `spacing` | `number` |

## `thestralui/glass/native:GlassBackdrop`, `thestralui/glass/same-style:GlassBackdrop`

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |
| `content` | `ReactNode` |

## `thestralui/glass/native:LivePhoto`

| Property | Type |
| --- | --- |
| `height?` | `number \| undefined` |
| `onLoad?` | `((ready: boolean) => void) \| undefined` |
| `poster?` | `ReactNode` |
| `testID?` | `string \| undefined` |
| `label` | `string` |
| `source` | `{ identifier: string; } \| { imageURI: string; videoURI: string; }` |

## `thestralui/glass/native:Map`, `thestralui/glass/same-style:Map`

| Property | Type |
| --- | --- |
| `basemap?` | `{ source: string; zoom: number; tileX: number; tileY: number; columns: number; rows: number; attribution: readonly { title: string; url: string; }[]; } \| undefined` |
| `height?` | `number \| undefined` |
| `labels?` | `{ zoomIn: string; zoomOut: string; cluster?: ((count: number) => string) \| undefined; group?: ((count: number, member: MapMarker, action: "zoom" \| "choose") => string) \| undefined; count?: ((count: number) => string) \| undefined; cancel?: string \| undefined; } \| undefined` |
| `onSelect?` | `((id: string) => void) \| undefined` |
| `showsPointsOfInterest?` | `boolean \| undefined` |
| `testID?` | `string \| undefined` |
| `tileSource?` | `{ url: (zoom: number, column: number, row: number) => string; attribution: readonly { title: string; url: string; }[]; } \| undefined` |
| `zoom?` | `number \| undefined` |
| `zoomOnCluster?` | `boolean \| undefined` |
| `center` | `{ latitude: number; longitude: number; }` |
| `label` | `string` |
| `markers` | `readonly MapMarker[]` |

## `thestralui/glass/native:PageIndicator`, `thestralui/glass/same-style:PageIndicator`

| Property | Type |
| --- | --- |
| `androidActiveShape?` | `"dot" \| "pill" \| undefined` |
| `compact?` | `boolean \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `valueText?` | `string \| undefined` |
| `accessibilityLabel` | `string` |
| `count` | `number` |
| `onPageChange` | `(page: number) => void` |
| `page` | `number` |

## `thestralui/glass/native:ReaderRevealGroup`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `keepRowsVisible?` | `boolean \| undefined` |
| `revealFromStart?` | `boolean \| undefined` |

## `thestralui/glass/native:SwipeActionRow`

| Property | Type |
| --- | --- |
| `label?` | `string \| undefined` |
| `onOpen?` | `(() => void) \| undefined` |
| `testID?` | `string \| undefined` |
| `action` | `RowAction` |
| `children` | `ReactNode` |
| `fallback` | `(open?: (() => void) \| undefined) => ReactNode` |

## `thestralui/glass/native:SystemColorWell`

| Property | Type |
| --- | --- |
| `androidFitContent?` | `boolean \| undefined` |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: string) => void` |
| `value` | `string` |

## `thestralui/glass/native:SystemDatePicker`

| Property | Type |
| --- | --- |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `maximumDate?` | `Date \| undefined` |
| `minimumDate?` | `Date \| undefined` |
| `mode?` | `"time" \| "date" \| "datetime" \| undefined` |
| `presentation?` | `"inline" \| "compact" \| "wheels" \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: Date) => void` |
| `value` | `Date` |

## `thestralui/glass/native:SystemPicker`

| Property | Type |
| --- | --- |
| `androidInlineColumns?` | `1 \| 2 \| undefined` |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `fullWidth?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `inlineIndicator?` | `"radio" \| "checkmark" \| undefined` |
| `presentation?` | `"menu" \| "inline" \| "wheel" \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: string) => void` |
| `options` | `readonly SystemPickerOption[]` |
| `value` | `string` |

## `thestralui/glass/native:SystemSegmentedControl`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `fullWidth?` | `boolean \| undefined` |
| `iosSelectionStyle?` | `"standard" \| "highContrast" \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: string) => void` |
| `options` | `readonly SystemPickerOption[]` |
| `value` | `string` |

## `thestralui/glass/native:SystemServiceButton`

| Property | Type |
| --- | --- |
| `disabled?` | `boolean \| undefined` |
| `fallback?` | `ReactNode` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `kind` | `"applePay" \| "appleSignIn" \| "appleWallet"` |
| `onPress` | `() => void` |

## `thestralui/glass/native:SystemSlider`

| Property | Type |
| --- | --- |
| `androidValueText?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `step?` | `number \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: number) => void` |
| `value` | `number` |

## `thestralui/glass/native:SystemStepper`

| Property | Type |
| --- | --- |
| `aria-describedby?` | `string \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-labelledby?` | `string \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `showValue?` | `boolean \| undefined` |
| `step?` | `number \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: number) => void` |
| `value` | `number` |

## `thestralui/glass/native:SystemSymbol`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `color?` | `string \| object \| undefined` |
| `effect?` | `SymbolEffect \| undefined` |
| `testID?` | `string \| undefined` |
| `trigger?` | `string \| number \| boolean \| undefined` |
| `weight?` | `"medium" \| "bold" \| "regular" \| "semibold" \| undefined` |
| `name` | `string` |
| `size` | `number` |

## `thestralui/glass/native:SystemTextField`

| Property | Type |
| --- | --- |
| `autoCorrect?` | `boolean \| undefined` |
| `autoFocus?` | `boolean \| undefined` |
| `caretHidden?` | `boolean \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `placeholder?` | `string \| undefined` |
| `ref?` | `Ref<{ blur(): void; }> \| undefined` |
| `secureTextEntry?` | `boolean \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `type?` | `"search" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: string) => void` |
| `value` | `string` |

## `thestralui/glass/native:SystemToggle`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `style?` | `StyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| undefined` |
| `typographyRole?` | `"body" \| "caption" \| "label" \| "title" \| "display" \| "footnote" \| "subheadline" \| "eyebrow" \| "hero" \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: boolean) => void` |
| `value` | `boolean` |

## `thestralui/glass/native:SystemWindowTint`


The declaration exposes no named props.

## `thestralui/glass/native:WebView`

| Property | Type |
| --- | --- |
| `allowRemoteJavaScript?` | `boolean \| undefined` |
| `height?` | `number \| undefined` |
| `labels?` | `Partial<Record<"loading" \| "error" \| "forward" \| "back" \| "retry", string>> \| undefined` |
| `loadDocument?` | `((uri: string, signal: AbortSignal) => Promise<Response>) \| undefined` |
| `loadingPlaceholder?` | `ReactNode` |
| `onNavigationStateChange?` | `((state: WebViewNavigationState) => void) \| undefined` |
| `testID?` | `string \| undefined` |
| `source` | `WebViewSource` |
| `title` | `string` |

## `thestralui/glass/same-style:Glass`, `thestralui/glass:Glass`, `thestralui/native:Glass`, `thestralui/web:Glass`, `thestralui:Glass`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `glassStyle?` | `"clear" \| "regular" \| undefined` |
| `interactive?` | `boolean \| undefined` |
| `materialAppearance?` | `"dark" \| "light" \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `opaqueTint?` | `string \| undefined` |
| `surface?` | `Color \| undefined` |
| `tint?` | `Color \| undefined` |

## `thestralui/glass/same-style:Glass.Group`, `thestralui/glass:Glass.Group`, `thestralui/native:Glass.Group`, `thestralui/web:Glass.Group`, `thestralui:Glass.Group`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `spacing?` | `Space \| undefined` |
