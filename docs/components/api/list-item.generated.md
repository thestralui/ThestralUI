# list-item public props

## `@thestralui/list-item:ListItemAccessoryContext`, `@thestralui/list-item:ListItemAccessoryContext.Provider`, `@thestralui/ui:ListItemAccessoryContext`, `@thestralui/ui:ListItemAccessoryContext.Provider`, `thestralui:ListItemAccessoryContext`, `thestralui:ListItemAccessoryContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `boolean` |

## `@thestralui/list-item:ListItemAccessoryContext.Consumer`, `@thestralui/ui:ListItemAccessoryContext.Consumer`, `thestralui:ListItemAccessoryContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: boolean) => ReactNode` |

## `@thestralui/list-item:ListItemContext`, `@thestralui/ui:ListItemContext`, `thestralui:ListItemContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `{ size?: string \| boolean \| undefined; variant?: "outlined" \| undefined; color?: Color \| undefined; }` |

## `@thestralui/list-item:ListItemContext.Provider`, `@thestralui/ui:ListItemContext.Provider`, `thestralui:ListItem.Apply`, `thestralui:ListItemContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `color?` | `Color \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `string \| boolean \| undefined` |
| `variant?` | `"outlined" \| undefined` |
| `value` | `{ size?: string \| boolean \| undefined; variant?: "outlined" \| undefined; color?: Color \| undefined; }` |

## `@thestralui/list-item:ListItemContext.Consumer`, `@thestralui/ui:ListItemContext.Consumer`, `thestralui:ListItemContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: { size?: string \| boolean \| undefined; variant?: "outlined" \| undefined; color?: Color \| undefined; }) => ReactNode` |

## `@thestralui/list-item:ListItemFrame`, `@thestralui/ui:ListItemFrame`, `thestralui:ListItemFrame`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<string \| boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `@thestralui/list-item:ListItemSubtitle`, `@thestralui/list-item:ListItemText`, `@thestralui/list-item:ListItemTitle`, `@thestralui/ui:ListItemSubtitle`, `@thestralui/ui:ListItemText`, `@thestralui/ui:ListItemTitle`, `thestralui:ListItemSubtitle`, `thestralui:ListItemText`, `thestralui:ListItemTitle`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `dir`, `onLayout`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onTextLayout` |

## `thestralui:ListItem`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `accessory?` | `"none" \| "checkmark" \| "disclosure" \| "detail" \| undefined` |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `checked?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `color?` | `((GetThemeValueForKey<"color"> \| FlatStyleObject<GetThemeValueForKey<"color"> \| undefined>) & Color) \| undefined` |
| `dir?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `ellipsis?` | `FlatStyleValue<boolean \| "unset" \| undefined>` |
| `font?` | `FlatStyleValue<string \| undefined>` |
| `fontStyle?` | `FlatStyleValue<"unset" \| "normal" \| "italic" \| undefined>` |
| `fontVariant?` | `FlatStyleValue<"unset" \| readonly ____FontVariant_Internal[] \| undefined>` |
| `fontVariationSettings?` | `FlatStyleValue<____FontVariationSettings_Internal \| undefined>` |
| `fontWeight?` | `FlatStyleValue<"unset" \| GetThemeValueForKey<"fontWeight"> \| 100 \| 200 \| 300 \| 400 \| 500 \| 600 \| 700 \| 800 \| 900 \| undefined>` |
| `icon?` | `Element \| FunctionComponent<{ color?: any; size?: any; }> \| null \| undefined` |
| `iconAfter?` | `Element \| FunctionComponent<{ color?: any; size?: any; }> \| null \| undefined` |
| `iconSize?` | `string \| number \| boolean \| undefined` |
| `lineHeight?` | `FlatStyleValue<"unset" \| GetThemeValueForKey<"lineHeight"> \| undefined>` |
| `maxFontSizeMultiplier?` | `number \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `noTextWrap?` | `boolean \| undefined` |
| `numberOfLines?` | `FlatStyleValue<number \| "unset" \| undefined>` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `scaleIcon?` | `number \| undefined` |
| `separator?` | `boolean \| undefined` |
| `size?` | `string \| boolean \| undefined` |
| `subTitle?` | `ReactNode` |
| `systemImage?` | `string \| undefined` |
| `textAlign?` | `FlatStyleValue<"left" \| "right" \| "start" \| "end" \| "unset" \| "center" \| "auto" \| "justify" \| undefined>` |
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
| `textTransform?` | `FlatStyleValue<"none" \| "unset" \| "capitalize" \| "lowercase" \| "uppercase" \| undefined>` |
| `title?` | `ReactNode` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| `writingDirection?` | `FlatStyleValue<"ltr" \| "rtl" \| "unset" \| "auto" \| undefined>` |
| Excluded inherited properties | `download`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui:ListItem.Frame`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<string \| boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui:ListItem.Icon`

| Property | Type |
| --- | --- |
| `scaleIcon?` | `number \| undefined` |
| `size?` | `string \| number \| boolean \| undefined` |
| `children` | `ReactNode` |

## `thestralui:ListItem.Subtitle`, `thestralui:ListItem.Text`, `thestralui:ListItem.Title`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<string \| number \| boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `dir`, `onLayout`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onTextLayout` |
