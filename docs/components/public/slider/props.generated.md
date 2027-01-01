# slider public props

## `thestralui/native:Range`, `thestralui/native:Slider.TrackActive`, `thestralui/native:SliderActive`, `thestralui/native:Track`, `thestralui/slider:Slider.TrackActive`, `thestralui/slider:SliderActive`, `thestralui/slider:SliderActiveFrame`, `thestralui/unstyled:Range`, `thestralui/unstyled:Slider.Track`, `thestralui/unstyled:Slider.TrackActive`, `thestralui/unstyled:SliderActive`, `thestralui/unstyled:SliderTrack`, `thestralui/unstyled:Track`, `thestralui/web:Range`, `thestralui/web:Slider.TrackActive`, `thestralui/web:SliderActive`, `thestralui/web:Track`, `thestralui:Range`, `thestralui:Slider.TrackActive`, `thestralui:SliderActive`, `thestralui:Track`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |

## `thestralui/native:Slider`, `thestralui/slider:Slider`, `thestralui/web:Slider`, `thestralui:Slider`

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
| `tint?` | `Color \| undefined` |
| `value?` | `number[] \| undefined` |

## `thestralui/native:Slider.Track`, `thestralui/native:SliderTrack`, `thestralui/slider:Slider.Track`, `thestralui/slider:SliderTrack`, `thestralui/slider:SliderTrackFrame`, `thestralui/web:Slider.Track`, `thestralui/web:SliderTrack`, `thestralui:Slider.Track`, `thestralui:SliderTrack`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SliderSize \| undefined>> \| undefined` |

## `thestralui/native:Slider.Thumb`, `thestralui/native:SliderThumb`, `thestralui/slider:Slider.Thumb`, `thestralui/slider:SliderThumb`, `thestralui/slider:SliderThumbFrame`, `thestralui/web:Slider.Thumb`, `thestralui/web:SliderThumb`, `thestralui:Slider.Thumb`, `thestralui:SliderThumb`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `index?` | `number \| undefined` |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<boolean \| "sm" \| "md" \| "lg" \| "xs" \| "xl" \| undefined>> \| undefined` |

## `thestralui/native:SliderActiveFrame`, `thestralui/native:SliderFrame`, `thestralui/native:SliderTrackFrame`, `thestralui/unstyled:SliderActiveFrame`, `thestralui/unstyled:SliderFrame`, `thestralui/unstyled:SliderTrackFrame`, `thestralui/web:SliderActiveFrame`, `thestralui/web:SliderFrame`, `thestralui/web:SliderTrackFrame`, `thestralui:SliderActiveFrame`, `thestralui:SliderFrame`, `thestralui:SliderTrackFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `orientation?` | `FlatClauseString \| NonNullable<"horizontal" \| "vertical" \| undefined> \| FlatStyleObject<NonNullable<"horizontal" \| "vertical" \| undefined>> \| undefined` |

## `thestralui/native:SliderContext`, `thestralui/unstyled:SliderContext`, `thestralui/web:SliderContext`, `thestralui:SliderContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `SliderContextValue` |

## `thestralui/native:SliderContext.Provider`, `thestralui/unstyled:SliderContext.Provider`, `thestralui/web:SliderContext.Provider`, `thestralui:SliderContext.Provider`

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

## `thestralui/native:SliderContext.Consumer`, `thestralui/unstyled:SliderContext.Consumer`, `thestralui/web:SliderContext.Consumer`, `thestralui:SliderContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: SliderContextValue) => ReactNode` |

## `thestralui/native:SliderThumbFrame`, `thestralui/unstyled:SliderThumbFrame`, `thestralui/web:SliderThumbFrame`, `thestralui:SliderThumbFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |

## `thestralui/native:Thumb`, `thestralui/unstyled:Slider.Thumb`, `thestralui/unstyled:SliderThumb`, `thestralui/unstyled:Thumb`, `thestralui/web:Thumb`, `thestralui:Thumb`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `__scopeSlider?` | `string \| undefined` |
| `circular?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `elevate?` | `FlatStyleValue<NonNullable<boolean \| undefined>> \| undefined` |
| `index?` | `number \| undefined` |
| `size?` | `string \| number \| boolean \| undefined` |

## `thestralui/unstyled:Slider`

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
| `tint?` | `Color \| undefined` |
| `value?` | `number[] \| undefined` |
