# react-native-web public props

## `thestralui/react-native-web:ActivityIndicator`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| null \| undefined` |
| `animating?` | `boolean \| undefined` |
| `color?` | `string \| undefined` |
| `hidesWhenStopped?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `nativeID?` | `string \| null \| undefined` |
| `onLayout?` | `((e: LayoutEvent) => void) \| undefined` |
| `ref?` | `Ref<HTMLElement> \| undefined` |
| `size?` | `number \| "small" \| "large" \| undefined` |
| `style?` | `GenericStyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| null \| undefined` |

## `thestralui/react-native-web:Image`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| null \| undefined` |
| `blurRadius?` | `number \| undefined` |
| `defaultSource?` | `Source \| undefined` |
| `id?` | `string \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `nativeID?` | `string \| null \| undefined` |
| `onError?` | `((event: { nativeEvent: { error: string; }; }) => void) \| undefined` |
| `onLayout?` | `((e: LayoutEvent) => void) \| undefined` |
| `onLoad?` | `((event: { nativeEvent: Event; }) => void) \| undefined` |
| `onLoadEnd?` | `((e: any) => void) \| undefined` |
| `onLoadStart?` | `((e: any) => void) \| undefined` |
| `ref?` | `Ref<HTMLElement> \| undefined` |
| `resizeMode?` | `ResizeMode \| undefined` |
| `source?` | `string \| number \| SourceObject \| undefined` |
| `style?` | `((false \| void \| "" \| ImageStyle \| readonly GenericStyleProp<ImageStyle>[]) & (false \| void \| "" \| ViewStyle \| readonly GenericStyleProp<ViewStyle>[])) \| null \| undefined` |
| `testID?` | `string \| null \| undefined` |

## `thestralui/react-native-web:PanResponder`


The declaration exposes no named props.

## `thestralui/react-native-web:Pressable`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| null \| undefined` |
| `accessibilityRole?` | `string \| null \| undefined` |
| `accessibilityState?` | `{ disabled?: boolean \| undefined; selected?: boolean \| undefined; expanded?: boolean \| undefined; checked?: boolean \| "mixed" \| undefined; busy?: boolean \| undefined; } \| undefined` |
| `aria-disabled?` | `boolean \| undefined` |
| `children?` | `ReactNode \| ((state: StateCallbackType) => ReactNode)` |
| `delayLongPress?` | `number \| null \| undefined` |
| `disabled?` | `boolean \| null \| undefined` |
| `id?` | `string \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `nativeID?` | `string \| null \| undefined` |
| `onBlur?` | `((e: any) => void) \| undefined` |
| `onFocus?` | `((e: any) => void) \| undefined` |
| `onHoverIn?` | `any` |
| `onHoverOut?` | `any` |
| `onLayout?` | `((e: LayoutEvent) => void) \| undefined` |
| `onLongPress?` | `((event: PressEvent) => void) \| undefined` |
| `onPress?` | `((event: SyntheticEvent<HTMLElement, Event>) => void) \| undefined` |
| `onPressIn?` | `((event: PressEvent) => void) \| undefined` |
| `onPressMove?` | `((event: MoveEvent) => void) \| undefined` |
| `onPressOut?` | `((event: PressEvent) => void) \| undefined` |
| `ref?` | `Ref<HTMLElement> \| undefined` |
| `style?` | `GenericStyleProp<ViewStyle> \| ((state: StateCallbackType) => GenericStyleProp<ViewStyle> \| undefined) \| undefined` |
| `testID?` | `string \| null \| undefined` |

## `thestralui/react-native-web:ScrollView`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| null \| undefined` |
| `centerContent?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `contentContainerStyle?` | `GenericStyleProp<ViewStyle> \| undefined` |
| `horizontal?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `nativeID?` | `string \| null \| undefined` |
| `onContentSizeChange?` | `((width: number, height: number) => void) \| undefined` |
| `onLayout?` | `((e: LayoutEvent) => void) \| undefined` |
| `onScroll?` | `((event: { nativeEvent: { contentOffset: { readonly x: number; readonly y: number; }; contentSize: { readonly height: number; readonly width: number; }; layoutMeasurement: { readonly height: number; readonly width: number; }; }; timeStamp: number; }) => void) \| undefined` |
| `pagingEnabled?` | `boolean \| undefined` |
| `ref?` | `Ref<ScrollHost> \| undefined` |
| `scrollEnabled?` | `boolean \| undefined` |
| `scrollEventThrottle?` | `number \| undefined` |
| `showsHorizontalScrollIndicator?` | `boolean \| undefined` |
| `showsVerticalScrollIndicator?` | `boolean \| undefined` |
| `stickyHeaderIndices?` | `number[] \| undefined` |
| `style?` | `GenericStyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| null \| undefined` |

## `thestralui/react-native-web:Switch`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| null \| undefined` |
| `accessibilityState?` | `{ disabled?: boolean \| undefined; selected?: boolean \| undefined; expanded?: boolean \| undefined; checked?: boolean \| "mixed" \| undefined; busy?: boolean \| undefined; } \| undefined` |
| `aria-disabled?` | `boolean \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `onChange?` | `((event: { nativeEvent: { value: boolean; target: EventTarget \| null; }; }) => void) \| undefined` |
| `onValueChange?` | `((checked: boolean) => void) \| undefined` |
| `ref?` | `Ref<HTMLElement> \| undefined` |
| `style?` | `GenericStyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| null \| undefined` |
| `thumbColor?` | `string \| undefined` |
| `trackColor?` | `{ true?: string \| undefined; false?: string \| undefined; } \| undefined` |
| `value?` | `boolean \| undefined` |

## `thestralui/react-native-web:TextInput`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| null \| undefined` |
| `autoComplete?` | `HTMLInputAutoCompleteAttribute \| undefined` |
| `autoFocus?` | `boolean \| undefined` |
| `defaultValue?` | `string \| number \| readonly string[] \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `editable?` | `boolean \| undefined` |
| `id?` | `string \| undefined` |
| `inputMode?` | `"search" \| "text" \| "none" \| "email" \| "tel" \| "url" \| "numeric" \| "decimal" \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `maxLength?` | `number \| undefined` |
| `multiline?` | `boolean \| undefined` |
| `onBlur?` | `FocusEventHandler<InputHost> \| undefined` |
| `onChange?` | `ChangeEventHandler<InputHost, HTMLInputElement> \| undefined` |
| `onChangeText?` | `((text: string) => void) \| undefined` |
| `onFocus?` | `FocusEventHandler<InputHost> \| undefined` |
| `placeholder?` | `string \| undefined` |
| `readOnly?` | `boolean \| undefined` |
| `ref?` | `Ref<InputHost> \| undefined` |
| `secureTextEntry?` | `boolean \| undefined` |
| `style?` | `GenericStyleProp<ViewStyle> \| undefined` |
| `testID?` | `string \| null \| undefined` |
| `value?` | `string \| number \| readonly string[] \| undefined` |
