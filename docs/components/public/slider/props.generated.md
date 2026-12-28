# slider public props

## `@thestralui/slider:Range`, `@thestralui/slider:Slider.Track`, `@thestralui/slider:Slider.TrackActive`, `@thestralui/slider:SliderActive`, `@thestralui/slider:SliderTrack`, `@thestralui/slider:Track`, `@thestralui/ui:Range`, `@thestralui/ui:Slider.Track`, `@thestralui/ui:Slider.TrackActive`, `@thestralui/ui:SliderActive`, `@thestralui/ui:SliderTrack`, `@thestralui/ui:Track`, `thestralui:Range`, `thestralui:Slider.TrackActive`, `thestralui:SliderActive`, `thestralui:Track`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |

## `@thestralui/slider:Slider`, `@thestralui/ui:Slider`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `defaultValue?` | `number[] \| undefined` |
| `dir?` | `Direction \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `minStepsBetweenThumbs?` | `number \| undefined` |
| `native?` | `NativeValue<NativePlatform> \| undefined` |
| `onSlideEnd?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, value: number) => void) \| undefined` |
| `onSlideMove?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, value: number) => void) \| undefined` |
| `onSlideStart?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, value: number, target: "track" \| "thumb") => void) \| undefined` |
| `onValueChange?` | `((value: number[]) => void) \| undefined` |
| `orientation?` | `"horizontal" \| "vertical" \| undefined` |
| `ref?` | `Ref<unknown> \| undefined` |
| `size?` | `string \| number \| boolean \| undefined` |
| `step?` | `number \| undefined` |
| `value?` | `number[] \| undefined` |

## `@thestralui/slider:Slider.Thumb`, `@thestralui/slider:SliderThumb`, `@thestralui/slider:Thumb`, `@thestralui/ui:Slider.Thumb`, `@thestralui/ui:SliderThumb`, `@thestralui/ui:Thumb`, `thestralui:Thumb`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `index?` | `number \| undefined` |
| `size?` | `string \| number \| boolean \| undefined` |

## `@thestralui/slider:SliderActiveFrame`, `@thestralui/slider:SliderFrame`, `@thestralui/slider:SliderTrackFrame`, `@thestralui/ui:SliderActiveFrame`, `@thestralui/ui:SliderFrame`, `@thestralui/ui:SliderTrackFrame`, `thestralui:SliderActiveFrame`, `thestralui:SliderFrame`, `thestralui:SliderTrackFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |

## `@thestralui/slider:SliderContext`, `@thestralui/ui:SliderContext`, `thestralui:SliderContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `SliderContextValue` |

## `@thestralui/slider:SliderContext.Provider`, `@thestralui/ui:SliderContext.Provider`, `thestralui:SliderContext.Provider`

| Property | Type |
| --- | --- |
| `androidDrag?` | `{ index: number \| null; locked: Set<number>; } \| undefined` |
| `children?` | `ReactNode` |
| `disabled?` | `boolean \| undefined` |
| `iosRange?` | `boolean \| undefined` |
| `label?` | `string \| undefined` |
| `lockedThumbs?` | `Set<number> \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `orientation?` | `"horizontal" \| "vertical" \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `string \| number \| boolean \| null \| undefined` |
| `stepThumb?` | `((index: number, steps: number) => void) \| undefined` |
| `thumbs?` | `Map<ThestralUIElement, number> \| undefined` |
| `valueIndexToChangeRef?` | `MutableRefObject<number> \| undefined` |
| `values?` | `number[] \| undefined` |
| `value` | `SliderContextValue` |

## `@thestralui/slider:SliderContext.Consumer`, `@thestralui/ui:SliderContext.Consumer`, `thestralui:SliderContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: SliderContextValue) => ReactNode` |

## `@thestralui/slider:SliderThumbFrame`, `@thestralui/ui:SliderThumbFrame`, `thestralui:SliderThumbFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `thestralui:Slider`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `defaultValue?` | `number[] \| undefined` |
| `dir?` | `Direction \| undefined` |
| `max?` | `number \| undefined` |
| `min?` | `number \| undefined` |
| `minStepsBetweenThumbs?` | `number \| undefined` |
| `native?` | `NativeValue<NativePlatform> \| undefined` |
| `onSlideEnd?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, value: number) => void) \| undefined` |
| `onSlideMove?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, value: number) => void) \| undefined` |
| `onSlideStart?` | `((event: Readonly<Omit<Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ changedTouches: readonly Readonly<any>[]; force?: number \| undefined; identifier: number; locationX: number; locationY: number; pageX: number; pageY: number; target: number \| undefined; timestamp: number; touches: readonly Readonly<any>[]; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>, "touchHistory"> & { touchHistory: Readonly<{ indexOfSingleActiveTouch: number; mostRecentTimeStamp: number; numberActiveTouches: number; touchBank: readonly Readonly<{ touchActive: boolean; startPageX: number; startPageY: number; startTimeStamp: number; currentPageX: number; currentPageY: number; currentTimeStamp: number; previousPageX: number; previousPageY: number; previousTimeStamp: number; }>[]; }>; }>, value: number, target: "track" \| "thumb") => void) \| undefined` |
| `onValueChange?` | `((value: number[]) => void) \| undefined` |
| `orientation?` | `"horizontal" \| "vertical" \| undefined` |
| `ref?` | `((((instance: unknown) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<unknown>) & (((instance: ThestralUIElement \| null) => void \| (() => VoidOrUndefinedOnly)) \| RefObject<ThestralUIElement \| null>)) \| null \| undefined` |
| `size?` | `string \| number \| boolean \| undefined` |
| `step?` | `number \| undefined` |
| `value?` | `number[] \| undefined` |

## `thestralui:Slider.Track`, `thestralui:SliderTrack`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SliderSize \| undefined>> \| undefined` |

## `thestralui:Slider.Thumb`, `thestralui:SliderThumb`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `index?` | `number \| undefined` |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<boolean \| "xs" \| "sm" \| "md" \| "lg" \| "xl" \| undefined>> \| undefined` |
