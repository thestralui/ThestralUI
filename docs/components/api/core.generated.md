# core public props

## `@thestralui/core:ControlInput`

| Property | Type |
| --- | --- |
| `accessibilityLabel?` | `string \| undefined` |
| `allowDeselect?` | `boolean \| undefined` |
| `direction?` | `"ltr" \| "rtl" \| undefined` |
| `disabled?` | `boolean \| undefined` |
| `fullWidth?` | `boolean \| undefined` |
| `label?` | `string \| undefined` |
| `labelledBy?` | `string \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `minStepsBetweenThumbs?` | `number \| undefined` |
| `onChange?` | `((value: InputValue, propose?: ((value: string) => void) \| undefined) => void) \| undefined` |
| `onLayout?` | `((event: any) => void) \| undefined` |
| `onPress?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>) => void) \| undefined` |
| `options?` | `readonly InputOption[] \| undefined` |
| `orientation?` | `"horizontal" \| "vertical" \| undefined` |
| `placeholder?` | `string \| undefined` |
| `pointerEvents?` | `"none" \| undefined` |
| `ref?` | `Ref<any> \| undefined` |
| `step?` | `number \| undefined` |
| `style?` | `unknown` |
| `testID?` | `string \| undefined` |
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
