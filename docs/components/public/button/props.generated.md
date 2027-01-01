# button public props

## `thestralui/button:Button`, `thestralui/native:Button`, `thestralui/web:Button`, `thestralui:Button`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `ellipsis?` | `FlatStyleValue<boolean \| "unset" \| undefined>` |
| `font?` | `FlatStyleValue<string \| undefined>` |
| `fontStyle?` | `FlatStyleValue<"normal" \| "italic" \| "unset" \| undefined>` |
| `fontVariant?` | `FlatStyleValue<"unset" \| readonly ____FontVariant_Internal[] \| undefined>` |
| `fontVariationSettings?` | `FlatStyleValue<____FontVariationSettings_Internal \| undefined>` |
| `fontWeight?` | `FlatStyleValue<"unset" \| GetThemeValueForKey<"fontWeight"> \| 100 \| 200 \| 300 \| 400 \| 500 \| 600 \| 700 \| 800 \| 900 \| undefined>` |
| `form?` | `string \| undefined` |
| `formAction?` | `string \| undefined` |
| `formEncType?` | `string \| undefined` |
| `formMethod?` | `string \| undefined` |
| `formNoValidate?` | `boolean \| undefined` |
| `formTarget?` | `string \| undefined` |
| `icon?` | `"left" \| "right" \| Element \| "check" \| "close" \| "down" \| "minus" \| "more" \| "plus" \| "up" \| FunctionComponent<{ color?: any; size?: any; }> \| ((props: { color?: any; size?: any; }) => ReactNode) \| null \| undefined` |
| `iconAfter?` | `"left" \| "right" \| Element \| "check" \| "close" \| "down" \| "minus" \| "more" \| "plus" \| "up" \| FunctionComponent<{ color?: any; size?: any; }> \| ((props: { color?: any; size?: any; }) => ReactNode) \| null \| undefined` |
| `iconSize?` | `number \| undefined` |
| `maxFontSizeMultiplier?` | `number \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `noTextWrap?` | `boolean \| undefined` |
| `numberOfLines?` | `FlatStyleValue<number \| "unset" \| undefined>` |
| `scaleIcon?` | `number \| undefined` |
| `size?` | `FlatStyleValue<ButtonSize> \| undefined` |
| `systemImage?` | `string \| undefined` |
| `textAlign?` | `FlatStyleValue<"center" \| "left" \| "right" \| "start" \| "end" \| "unset" \| "auto" \| "justify" \| undefined>` |
| `textDecoration?` | `FlatStyleValue<string \| undefined>` |
| `textDecorationColor?` | `FlatStyleValue<number \| NativeColorValue \| GetThemeValueForKey<"textDecorationColor"> \| null \| undefined>` |
| `textDecorationDistance?` | `FlatStyleValue<number \| "unset" \| undefined>` |
| `textDecorationLine?` | `FlatStyleValue<"none" \| "unset" \| "line-through" \| "underline" \| "underline line-through" \| undefined>` |
| `textDecorationStyle?` | `FlatStyleValue<"unset" \| "dashed" \| "dotted" \| "double" \| "solid" \| "wavy" \| undefined>` |
| `textProps?` | `Partial<GetFinalProps<TextNonStyleProps, TextStylePropsBase, { size?: GetFontSizedInput \| undefined; }>> \| undefined` |
| `textShadow?` | `FlatStyleValue<string \| undefined>` |
| `textShadowColor?` | `FlatStyleValue<number \| NativeColorValue \| GetThemeValueForKey<"textShadowColor"> \| null \| undefined>` |
| `textShadowOffset?` | `FlatStyleValue<"unset" \| Readonly<{ width: number; height: number; }> \| undefined>` |
| `textShadowRadius?` | `FlatStyleValue<number \| "unset" \| undefined>` |
| `textTransform?` | `FlatStyleValue<"none" \| "capitalize" \| "uppercase" \| "lowercase" \| "unset" \| undefined>` |
| `title?` | `string \| undefined` |
| `type?` | `"button" \| "reset" \| "submit" \| undefined` |
| `value?` | `string \| number \| readonly string[] \| undefined` |
| `variant?` | `FlatClauseString \| NonNullable<"text" \| "filled" \| "bordered" \| "soft" \| "destructive" \| "glass" \| "outlined" \| "plain" \| "quiet" \| "tinted" \| undefined> \| FlatStyleObject<NonNullable<"text" \| "filled" \| "bordered" \| "soft" \| "destructive" \| "glass" \| "outlined" \| "plain" \| "quiet" \| "tinted" \| undefined>> \| undefined` |
| `writingDirection?` | `FlatStyleValue<"ltr" \| "rtl" \| "unset" \| "auto" \| undefined>` |
| Excluded inherited properties | `download`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/button:Button.Frame`, `thestralui/button:ButtonFrame`, `thestralui/native:Button.Frame`, `thestralui/native:ButtonFrame`, `thestralui/web:Button.Frame`, `thestralui/web:ButtonFrame`, `thestralui:Button.Frame`, `thestralui:ButtonFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<ButtonSize \| undefined>> \| undefined` |
| `variant?` | `FlatClauseString \| NonNullable<"text" \| "filled" \| "bordered" \| "soft" \| "destructive" \| "glass" \| "outlined" \| "plain" \| "quiet" \| "tinted" \| undefined> \| FlatStyleObject<NonNullable<"text" \| "filled" \| "bordered" \| "soft" \| "destructive" \| "glass" \| "outlined" \| "plain" \| "quiet" \| "tinted" \| undefined>> \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/button:Button.Icon`, `thestralui/button:ButtonIcon`, `thestralui/native:Button.Icon`, `thestralui/native:ButtonIcon`, `thestralui/unstyled:ButtonIcon`, `thestralui/web:Button.Icon`, `thestralui/web:ButtonIcon`, `thestralui:Button.Icon`, `thestralui:ButtonIcon`

| Property | Type |
| --- | --- |
| `color?` | `string \| undefined` |
| `scaleIcon?` | `number \| undefined` |
| `size?` | `number \| undefined` |
| `children` | `ReactNode` |

## `thestralui/button:Button.Text`, `thestralui/button:ButtonText`, `thestralui/native:Button.Text`, `thestralui/native:ButtonText`, `thestralui/web:Button.Text`, `thestralui/web:ButtonText`, `thestralui:Button.Text`, `thestralui:ButtonText`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<ButtonSize \| undefined>> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/unstyled:ButtonFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"soft"> \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/unstyled:ButtonText`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |
