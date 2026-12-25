# core public props

## `@thestralui/core:ControlInput`

| Property | Type |
| --- | --- |
| `accentColor?` | `string \| undefined` |
| `accessibilityLabel?` | `string \| undefined` |
| `accessibilityValue?` | `string \| undefined` |
| `allowDeselect?` | `boolean \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `disabledThumbs?` | `readonly number[] \| undefined` |
| `fullWidth?` | `boolean \| undefined` |
| `hostProps?` | `ViewProps \| undefined` |
| `label?` | `string \| undefined` |
| `labelledBy?` | `string \| undefined` |
| `layoutProps?` | `object \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `minStepsBetweenThumbs?` | `number \| undefined` |
| `onChange?` | `((value: InputValue, propose?: ((value: string) => void) \| undefined) => void) \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `onPress?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>) => void) \| undefined` |
| `onSlide?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, phase: "start" \| "end" \| "move", position: number) => void) \| undefined` |
| `options?` | `readonly InputOption[] \| undefined` |
| `orientation?` | `"horizontal" \| "vertical" \| undefined` |
| `placeholder?` | `string \| undefined` |
| `pointerEvents?` | `"none" \| "auto" \| "box-none" \| "box-only" \| undefined` |
| `radioCount?` | `number \| undefined` |
| `radioGroupID?` | `string \| undefined` |
| `radioIndex?` | `number \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `sliderActiveTint?` | `number \| undefined` |
| `sliderThumbTint?` | `number \| undefined` |
| `sliderTrackTint?` | `number \| undefined` |
| `step?` | `number \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `thumbLabels?` | `readonly string[] \| undefined` |
| `thumbSize?` | `number \| undefined` |
| `thumbs?` | `readonly { valueText?: string \| undefined; hint?: string \| undefined; labelledBy?: string \| undefined; }[] \| undefined` |
| `trackHeight?` | `number \| undefined` |
| `component` | `"Select" \| "Slider" \| "SliderRange" \| "ToggleGroup" \| "ToggleGroupMultiple" \| "Switch" \| "Checkbox" \| "RadioGroup"` |
| `value` | `InputValue` |

## `@thestralui/core:LayoutMeasurementController`

| Property | Type |
| --- | --- |
| `children` | `ReactNode` |
| `disable` | `boolean` |

## `@thestralui/core:SystemCard`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `variant` | `"filled" \| "outlined" \| "elevated"` |

## `@thestralui/core:SystemControlFrame`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |

## `@thestralui/core:SystemDisclosure`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `locked?` | `boolean \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `onPress?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `component` | `"Accordion" \| "Collapsible"` |
| `expanded` | `boolean` |
| `label` | `string` |

## `@thestralui/core:SystemEmpty`

| Property | Type |
| --- | --- |
| `accessible?` | `boolean \| undefined` |
| `onActivate?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }> & { nativeEvent: { index: number; }; }) => void) \| undefined` |
| `onInputSize?` | `((event: { nativeEvent: { height: number; }; }) => void) \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `configuration` | `{ title: string; description?: string \| undefined; symbol?: string \| undefined; symbolSize?: number \| undefined; dark?: boolean \| undefined; actions?: readonly { title: string; disabled?: boolean \| undefined; testID?: string \| undefined; }[] \| undefined; }` |

## `@thestralui/core:SystemLabel`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| undefined` |
| `accessible?` | `boolean \| undefined` |
| `dark?` | `boolean \| undefined` |
| `heading?` | `boolean \| undefined` |
| `href?` | `string \| undefined` |
| `nativeID?` | `string \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `typography?` | `"body" \| "link" \| "badge" \| "bodyLarge" \| undefined` |
| `text` | `string` |

## `@thestralui/core:SystemListItem`

| Property | Type |
| --- | --- |
| `accessory?` | `"none" \| "checkmark" \| "disclosure" \| "detail" \| undefined` |
| `checked?` | `boolean \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `image?` | `string \| undefined` |
| `label?` | `string \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `onPress?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `separator?` | `boolean \| undefined` |
| `style?` | `unknown` |
| `subtitle?` | `string \| undefined` |
| `testID?` | `string \| undefined` |
| `title` | `string` |

## `@thestralui/core:SystemProgress`

| Property | Type |
| --- | --- |
| `label?` | `string \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `tint?` | `string \| undefined` |
| `track?` | `string \| undefined` |
| `trackThickness?` | `number \| undefined` |
| `valueLabel?` | `string \| undefined` |
| `value` | `number \| null` |

## `@thestralui/core:SystemSeparator`

| Property | Type |
| --- | --- |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `opaque?` | `boolean \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `vertical?` | `boolean \| undefined` |

## `@thestralui/core:SystemShape`

| Property | Type |
| --- | --- |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `configuration` | `{ circle: boolean; dark?: boolean \| undefined; }` |

## `@thestralui/core:SystemTabs`

| Property | Type |
| --- | --- |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `fullWidth?` | `boolean \| undefined` |
| `iosSelectionStyle?` | `"standard" \| "highContrast" \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `typography?` | `object \| undefined` |
| `label` | `string` |
| `onValueChange` | `(value: string) => void` |
| `options` | `readonly { label: string; value: string; disabled?: boolean \| undefined; testID?: string \| undefined; }[]` |
| `value` | `string` |

## `@thestralui/core:SystemTextPlaceholder`

| Property | Type |
| --- | --- |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
| `configuration` | `{ label: string; dark?: boolean \| undefined; }` |
