# list-item public props

## `thestralui/list-item:ListItem`, `thestralui/native:ListItem`, `thestralui/web:ListItem`, `thestralui:ListItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `accessory?` | `"none" \| "disclosure" \| "checkmark" \| "detail" \| undefined` |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `checked?` | `boolean \| undefined` |
| `color?` | `((GetThemeValueForKey<"color"> \| FlatStyleObject<GetThemeValueForKey<"color"> \| undefined>) & Color) \| undefined` |
| `dir?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `ellipsis?` | `FlatStyleValue<boolean \| "unset" \| undefined>` |
| `font?` | `FlatStyleValue<string \| undefined>` |
| `fontStyle?` | `FlatStyleValue<"normal" \| "italic" \| "unset" \| undefined>` |
| `fontVariant?` | `FlatStyleValue<"unset" \| readonly ____FontVariant_Internal[] \| undefined>` |
| `fontVariationSettings?` | `FlatStyleValue<____FontVariationSettings_Internal \| undefined>` |
| `fontWeight?` | `FlatStyleValue<"unset" \| GetThemeValueForKey<"fontWeight"> \| 100 \| 200 \| 300 \| 400 \| 500 \| 600 \| 700 \| 800 \| 900 \| undefined>` |
| `icon?` | `Element \| FunctionComponent<{ color?: any; size?: any; }> \| null \| undefined` |
| `iconAfter?` | `Element \| FunctionComponent<{ color?: any; size?: any; }> \| null \| undefined` |
| `iconSize?` | `string \| number \| boolean \| undefined` |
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
| `title?` | `ReactNode` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| `writingDirection?` | `FlatStyleValue<"ltr" \| "rtl" \| "unset" \| "auto" \| undefined>` |
| Excluded inherited properties | `download`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/list-item:ListItem.Apply`, `thestralui/native:ListItem.Apply`, `thestralui/native:ListItemContext.Provider`, `thestralui/unstyled:ListItemContext.Provider`, `thestralui/web:ListItem.Apply`, `thestralui/web:ListItemContext.Provider`, `thestralui:ListItem.Apply`, `thestralui:ListItemContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `color?` | `Color \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `string \| boolean \| undefined` |
| `variant?` | `"outlined" \| undefined` |
| `value` | `{ size?: string \| boolean \| undefined; variant?: "outlined" \| undefined; color?: Color \| undefined; }` |

## `thestralui/list-item:ListItem.Frame`, `thestralui/list-item:ListItemFrame`, `thestralui/native:ListItem.Frame`, `thestralui/web:ListItem.Frame`, `thestralui:ListItem.Frame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `active?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<string \| boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/list-item:ListItem.Icon`, `thestralui/list-item:ListItemIcon`, `thestralui/native:ListItem.Icon`, `thestralui/web:ListItem.Icon`, `thestralui:ListItem.Icon`

| Property | Type |
| --- | --- |
| `scaleIcon?` | `number \| undefined` |
| `size?` | `string \| number \| boolean \| undefined` |
| `children` | `ReactNode` |

## `thestralui/list-item:ListItem.Subtitle`, `thestralui/list-item:ListItem.Text`, `thestralui/list-item:ListItem.Title`, `thestralui/list-item:ListItemSubtitle`, `thestralui/list-item:ListItemText`, `thestralui/list-item:ListItemTitle`, `thestralui/native:ListItem.Subtitle`, `thestralui/native:ListItem.Text`, `thestralui/native:ListItem.Title`, `thestralui/web:ListItem.Subtitle`, `thestralui/web:ListItem.Text`, `thestralui/web:ListItem.Title`, `thestralui:ListItem.Subtitle`, `thestralui:ListItem.Text`, `thestralui:ListItem.Title`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<string \| number \| boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/native:ListItemAccessoryContext`, `thestralui/native:ListItemAccessoryContext.Provider`, `thestralui/unstyled:ListItemAccessoryContext`, `thestralui/unstyled:ListItemAccessoryContext.Provider`, `thestralui/web:ListItemAccessoryContext`, `thestralui/web:ListItemAccessoryContext.Provider`, `thestralui:ListItemAccessoryContext`, `thestralui:ListItemAccessoryContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `boolean` |

## `thestralui/native:ListItemAccessoryContext.Consumer`, `thestralui/unstyled:ListItemAccessoryContext.Consumer`, `thestralui/web:ListItemAccessoryContext.Consumer`, `thestralui:ListItemAccessoryContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: boolean) => ReactNode` |

## `thestralui/native:ListItemContext`, `thestralui/unstyled:ListItemContext`, `thestralui/web:ListItemContext`, `thestralui:ListItemContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `{ size?: string \| boolean \| undefined; variant?: "outlined" \| undefined; color?: Color \| undefined; }` |

## `thestralui/native:ListItemContext.Consumer`, `thestralui/unstyled:ListItemContext.Consumer`, `thestralui/web:ListItemContext.Consumer`, `thestralui:ListItemContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: { size?: string \| boolean \| undefined; variant?: "outlined" \| undefined; color?: Color \| undefined; }) => ReactNode` |

## `thestralui/native:ListItemFrame`, `thestralui/unstyled:ListItemFrame`, `thestralui/web:ListItemFrame`, `thestralui:ListItemFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disabled?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<string \| boolean \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/native:ListItemSubtitle`, `thestralui/native:ListItemText`, `thestralui/native:ListItemTitle`, `thestralui/unstyled:ListItemSubtitle`, `thestralui/unstyled:ListItemText`, `thestralui/unstyled:ListItemTitle`, `thestralui/web:ListItemSubtitle`, `thestralui/web:ListItemText`, `thestralui/web:ListItemTitle`, `thestralui:ListItemSubtitle`, `thestralui:ListItemText`, `thestralui:ListItemTitle`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<GetFontSizedInput \| undefined>> \| undefined` |
| `variant?` | `FlatStyleValue<"outlined"> \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |
