# menu public props

## `thestralui/menu:Menu`, `thestralui/native:Menu`, `thestralui/unstyled:Menu`, `thestralui/web:Menu`, `thestralui:Menu`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| FlipOptions \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `dir?` | `Direction \| undefined` |
| `disableRTL?` | `boolean \| undefined` |
| `modal?` | `boolean \| undefined` |
| `native?` | `NativeValue<"android" \| "ios" \| "mobile"> \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `onOpenChange?` | `((open: boolean) => void) \| undefined` |
| `onOpenWillChange?` | `((willOpen: boolean) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `resize?` | `boolean \| Omit<SizeOptions, "apply"> \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| ShiftOptions \| undefined` |
| `strategy?` | `Strategy \| undefined` |

## `thestralui/menu:Menu.Trigger`, `thestralui/native:Menu.Trigger`, `thestralui/unstyled:Menu.Trigger`, `thestralui/web:Menu.Trigger`, `thestralui:Menu.Trigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `action?` | `"press" \| "longPress" \| undefined` |
| `onKeydown?` | `((event: KeyboardEvent<Element>) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.TriggerGroup`, `thestralui/native:Menu.TriggerGroup`, `thestralui/unstyled:Menu.TriggerGroup`, `thestralui/web:Menu.TriggerGroup`, `thestralui:Menu.TriggerGroup`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `dir?` | `"ltr" \| "rtl" \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.Portal`, `thestralui/native:Menu.Portal`, `thestralui/unstyled:Menu.Portal`, `thestralui/web:Menu.Portal`, `thestralui:Menu.Portal`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `forceMount?` | `boolean \| undefined` |
| `ref?` | `Ref<FragmentInstance> \| undefined` |
| `scope?` | `string \| undefined` |
| `zIndex?` | `number \| undefined` |

## `thestralui/menu:Menu.Content`, `thestralui/native:Menu.Content`, `thestralui/unstyled:Menu.Content`, `thestralui/web:Menu.Content`, `thestralui:Menu.Content`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| "even-when-repositioning" \| undefined` |
| `disableDismissOnScroll?` | `boolean \| undefined` |
| `forceMount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `onCloseAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `onEntryFocus?` | `((details: RovingFocusEntryDetails) => void) \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/menu:Menu.Group`, `thestralui/menu:Menu.Separator`, `thestralui/native:Menu.Group`, `thestralui/native:Menu.Separator`, `thestralui/unstyled:Menu.Group`, `thestralui/unstyled:Menu.Separator`, `thestralui/web:Menu.Group`, `thestralui/web:Menu.Separator`, `thestralui:Menu.Group`, `thestralui:Menu.Separator`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.Label`, `thestralui/native:Menu.Label`, `thestralui/unstyled:Menu.Label`, `thestralui/web:Menu.Label`, `thestralui:Menu.Label`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `textValue?` | `string \| undefined` |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/menu:Menu.Item`, `thestralui/native:Menu.Item`, `thestralui/unstyled:Menu.Item`, `thestralui/web:Menu.Item`, `thestralui:Menu.Item`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `destructive?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `key?` | `string \| undefined` |
| `onSelect?` | `((event: Event) => void) \| undefined` |
| `preventCloseOnSelect?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.CheckboxItem`, `thestralui/native:Menu.CheckboxItem`, `thestralui/unstyled:Menu.CheckboxItem`, `thestralui/web:Menu.CheckboxItem`, `thestralui:Menu.CheckboxItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `checked?` | `CheckedState \| undefined` |
| `destructive?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `key?` | `string \| undefined` |
| `onCheckedChange?` | `((checked: boolean) => void) \| undefined` |
| `onSelect?` | `((event: Event) => void) \| undefined` |
| `onValueChange?` | `((state: "mixed" \| "off" \| "on", prevState: "mixed" \| "off" \| "on") => void) \| undefined` |
| `preventCloseOnSelect?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| `value?` | `boolean \| "mixed" \| "off" \| "on" \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.RadioGroup`, `thestralui/native:Menu.RadioGroup`, `thestralui/unstyled:Menu.RadioGroup`, `thestralui/web:Menu.RadioGroup`, `thestralui:Menu.RadioGroup`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `onValueChange?` | `((value: string) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `value?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.RadioItem`, `thestralui/native:Menu.RadioItem`, `thestralui/unstyled:Menu.RadioItem`, `thestralui/web:Menu.RadioItem`, `thestralui:Menu.RadioItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `destructive?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `onSelect?` | `((event: Event) => void) \| undefined` |
| `preventCloseOnSelect?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| `value` | `string` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.ItemIndicator`, `thestralui/native:Menu.ItemIndicator`, `thestralui/unstyled:Menu.ItemIndicator`, `thestralui/web:Menu.ItemIndicator`, `thestralui:Menu.ItemIndicator`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `forceMount?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.Arrow`, `thestralui/native:Menu.Arrow`, `thestralui/unstyled:Menu.Arrow`, `thestralui/web:Menu.Arrow`, `thestralui:Menu.Arrow`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| undefined` |
| `offset?` | `number \| ({ default?: string \| number \| UnionableString \| (string & {}) \| undefined; } & { [x: string]: string \| number \| UnionableString \| (string & {}) \| undefined; } & number) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `number \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.Sub`, `thestralui/native:Menu.Sub`, `thestralui/unstyled:Menu.Sub`, `thestralui/web:Menu.Sub`, `thestralui:Menu.Sub`

| Property | Type |
| --- | --- |
| `allowFlip?` | `boolean \| FlipOptions \| undefined` |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `disableRTL?` | `boolean \| undefined` |
| `offset?` | `OffsetOptions \| undefined` |
| `onOpenChange?` | `(((open: boolean) => void) & ((open: boolean) => void)) \| undefined` |
| `open?` | `boolean \| undefined` |
| `passThrough?` | `boolean \| undefined` |
| `placement?` | `Placement \| undefined` |
| `resize?` | `boolean \| Omit<SizeOptions, "apply"> \| undefined` |
| `scope?` | `string \| undefined` |
| `stayInFrame?` | `boolean \| ShiftOptions \| undefined` |
| `strategy?` | `Strategy \| undefined` |

## `thestralui/menu:Menu.SubTrigger`, `thestralui/native:Menu.SubTrigger`, `thestralui/unstyled:Menu.SubTrigger`, `thestralui/web:Menu.SubTrigger`, `thestralui:Menu.SubTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `destructive?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `key?` | `string \| undefined` |
| `onSelect?` | `((event?: Event \| undefined) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.SubContent`, `thestralui/native:Menu.SubContent`, `thestralui/unstyled:Menu.SubContent`, `thestralui/web:Menu.SubContent`, `thestralui:Menu.SubContent`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `animatePosition?` | `boolean \| "even-when-repositioning" \| undefined` |
| `disableDismissOnScroll?` | `boolean \| undefined` |
| `forceMount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/menu:Menu.ItemTitle`, `thestralui/menu:Menu.ItemSubtitle`, `thestralui/native:Menu.ItemTitle`, `thestralui/native:Menu.ItemSubtitle`, `thestralui/unstyled:Menu.ItemTitle`, `thestralui/unstyled:Menu.ItemSubtitle`, `thestralui/web:Menu.ItemTitle`, `thestralui/web:Menu.ItemSubtitle`, `thestralui:Menu.ItemTitle`, `thestralui:Menu.ItemSubtitle`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| Excluded inherited properties | `dir`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/menu:Menu.ItemIcon`, `thestralui/native:Menu.ItemIcon`, `thestralui/unstyled:Menu.ItemIcon`, `thestralui/web:Menu.ItemIcon`, `thestralui:Menu.ItemIcon`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `androidIconName?` | `string \| undefined` |
| `ios?` | `{ name: string; weight?: "black" \| "medium" \| "thin" \| "light" \| "bold" \| "regular" \| "semibold" \| "heavy" \| "ultraLight" \| undefined; scale?: "small" \| "medium" \| "large" \| undefined; hierarchicalColor?: string \| undefined; paletteColors?: string[] \| undefined; } \| undefined` |
| Excluded inherited properties | `download`, `onLayout`, `onMoveShouldSetResponder`, `onMoveShouldSetResponderCapture`, `onResponderEnd`, `onResponderGrant`, `onResponderMove`, `onResponderReject`, `onResponderRelease`, `onResponderStart`, `onResponderTerminate`, `onResponderTerminationRequest`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture`, `onStartShouldSetResponder`, `onStartShouldSetResponderCapture`, `rel` |

## `thestralui/menu:Menu.ItemImage`, `thestralui/native:Menu.ItemImage`, `thestralui/unstyled:Menu.ItemImage`, `thestralui/web:Menu.ItemImage`, `thestralui:Menu.ItemImage`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `about?` | `string \| undefined` |
| `accessKey?` | `string \| undefined` |
| `alt?` | `string \| undefined` |
| `androidIconName?` | `string \| undefined` |
| `aria-activedescendant?` | `string \| undefined` |
| `aria-atomic?` | `Booleanish \| undefined` |
| `aria-autocomplete?` | `"none" \| "inline" \| "list" \| "both" \| undefined` |
| `aria-braillelabel?` | `string \| undefined` |
| `aria-brailleroledescription?` | `string \| undefined` |
| `aria-colcount?` | `number \| undefined` |
| `aria-colindex?` | `number \| undefined` |
| `aria-colindextext?` | `string \| undefined` |
| `aria-colspan?` | `number \| undefined` |
| `aria-controls?` | `string \| undefined` |
| `aria-current?` | `boolean \| "time" \| "page" \| "true" \| "false" \| "step" \| "location" \| "date" \| undefined` |
| `aria-describedby?` | `string \| undefined` |
| `aria-description?` | `string \| undefined` |
| `aria-details?` | `string \| undefined` |
| `aria-dropeffect?` | `"link" \| "none" \| "copy" \| "move" \| "execute" \| "popup" \| undefined` |
| `aria-errormessage?` | `string \| undefined` |
| `aria-flowto?` | `string \| undefined` |
| `aria-grabbed?` | `Booleanish \| undefined` |
| `aria-haspopup?` | `boolean \| "dialog" \| "menu" \| "grid" \| "tree" \| "listbox" \| "true" \| "false" \| undefined` |
| `aria-invalid?` | `boolean \| "true" \| "false" \| "grammar" \| "spelling" \| undefined` |
| `aria-keyshortcuts?` | `string \| undefined` |
| `aria-level?` | `number \| undefined` |
| `aria-multiline?` | `Booleanish \| undefined` |
| `aria-multiselectable?` | `Booleanish \| undefined` |
| `aria-orientation?` | `"horizontal" \| "vertical" \| undefined` |
| `aria-owns?` | `string \| undefined` |
| `aria-placeholder?` | `string \| undefined` |
| `aria-posinset?` | `number \| undefined` |
| `aria-pressed?` | `boolean \| "mixed" \| "true" \| "false" \| undefined` |
| `aria-readonly?` | `Booleanish \| undefined` |
| `aria-relevant?` | `"text" \| "all" \| "additions" \| "additions removals" \| "additions text" \| "removals" \| "removals additions" \| "removals text" \| "text additions" \| "text removals" \| undefined` |
| `aria-required?` | `Booleanish \| undefined` |
| `aria-roledescription?` | `string \| undefined` |
| `aria-rowcount?` | `number \| undefined` |
| `aria-rowindex?` | `number \| undefined` |
| `aria-rowindextext?` | `string \| undefined` |
| `aria-rowspan?` | `number \| undefined` |
| `aria-setsize?` | `number \| undefined` |
| `aria-sort?` | `"none" \| "ascending" \| "descending" \| "other" \| undefined` |
| `autoCapitalize?` | `"none" \| (string & {}) \| "off" \| "on" \| "sentences" \| "words" \| "characters" \| undefined` |
| `autoCorrect?` | `string \| undefined` |
| `autoFocus?` | `boolean \| undefined` |
| `autoSave?` | `string \| undefined` |
| `blurRadius?` | `number \| undefined` |
| `capInsets?` | `Readonly<{ bottom?: number \| undefined; left?: number \| undefined; right?: number \| undefined; top?: number \| undefined; }> \| undefined` |
| `contentEditable?` | `"inherit" \| Booleanish \| "plaintext-only" \| undefined` |
| `contextMenu?` | `string \| undefined` |
| `crossOrigin?` | `"anonymous" \| "use-credentials" \| undefined` |
| `datatype?` | `string \| undefined` |
| `decoding?` | `"auto" \| "sync" \| "async" \| undefined` |
| `defaultChecked?` | `boolean \| undefined` |
| `defaultSource?` | `ImageSource \| undefined` |
| `defaultValue?` | `string \| number \| readonly string[] \| undefined` |
| `dir?` | `string \| undefined` |
| `draggable?` | `Booleanish \| undefined` |
| `enterKeyHint?` | `"search" \| "enter" \| "next" \| "done" \| "go" \| "previous" \| "send" \| undefined` |
| `exportparts?` | `string \| undefined` |
| `fadeDuration?` | `number \| undefined` |
| `fetchPriority?` | `"auto" \| "high" \| "low" \| undefined` |
| `focusable?` | `boolean \| undefined` |
| `hidden?` | `boolean \| undefined` |
| `inert?` | `boolean \| undefined` |
| `inlist?` | `string \| undefined` |
| `inputMode?` | `"search" \| "text" \| "none" \| "email" \| "tel" \| "url" \| "numeric" \| "decimal" \| undefined` |
| `internal_analyticTag?` | `string \| undefined` |
| `ios?` | `{ style?: { tint?: string \| undefined; } \| undefined; lazy?: boolean \| undefined; } \| undefined` |
| `is?` | `string \| undefined` |
| `itemID?` | `string \| undefined` |
| `itemProp?` | `string \| undefined` |
| `itemRef?` | `string \| undefined` |
| `itemScope?` | `boolean \| undefined` |
| `itemType?` | `string \| undefined` |
| `lang?` | `string \| undefined` |
| `loading?` | `"eager" \| "lazy" \| undefined` |
| `loadingIndicatorSource?` | `number \| Readonly<ImageURISource> \| undefined` |
| `nonce?` | `string \| undefined` |
| `objectPosition?` | `((string \| number \| UnionableString \| (string & {}) \| FlatStyleObject<string \| number \| (string & {}) \| undefined>) & ObjectPosition<string \| number>) \| undefined` |
| `onAbort?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onAbortCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onAnimationEnd?` | `AnimationEventHandler<HTMLImageElement> \| undefined` |
| `onAnimationEndCapture?` | `AnimationEventHandler<HTMLImageElement> \| undefined` |
| `onAnimationIteration?` | `AnimationEventHandler<HTMLImageElement> \| undefined` |
| `onAnimationIterationCapture?` | `AnimationEventHandler<HTMLImageElement> \| undefined` |
| `onAnimationStart?` | `AnimationEventHandler<HTMLImageElement> \| undefined` |
| `onAnimationStartCapture?` | `AnimationEventHandler<HTMLImageElement> \| undefined` |
| `onAuxClick?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onAuxClickCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onBeforeInputCapture?` | `InputEventHandler<HTMLImageElement> \| undefined` |
| `onBeforeToggle?` | `ToggleEventHandler<HTMLImageElement> \| undefined` |
| `onCanPlay?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onCanPlayCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onCanPlayThrough?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onCanPlayThroughCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onChangeCapture?` | `ChangeEventHandler<HTMLImageElement, Element> \| undefined` |
| `onCompositionEnd?` | `CompositionEventHandler<HTMLImageElement> \| undefined` |
| `onCompositionEndCapture?` | `CompositionEventHandler<HTMLImageElement> \| undefined` |
| `onCompositionStart?` | `CompositionEventHandler<HTMLImageElement> \| undefined` |
| `onCompositionStartCapture?` | `CompositionEventHandler<HTMLImageElement> \| undefined` |
| `onCompositionUpdate?` | `CompositionEventHandler<HTMLImageElement> \| undefined` |
| `onCompositionUpdateCapture?` | `CompositionEventHandler<HTMLImageElement> \| undefined` |
| `onContextMenuCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onCopyCapture?` | `ClipboardEventHandler<HTMLImageElement> \| undefined` |
| `onCutCapture?` | `ClipboardEventHandler<HTMLImageElement> \| undefined` |
| `onDoubleClickCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onDragCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragEndCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragEnterCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragExit?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragExitCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragLeaveCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragOverCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDragStartCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDropCapture?` | `DragEventHandler<HTMLImageElement> \| undefined` |
| `onDurationChange?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onDurationChangeCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onEmptied?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onEmptiedCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onEncrypted?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onEncryptedCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onEnded?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onEndedCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onError?` | `((event: SyntheticEvent<HTMLImageElement, Event> \| Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<ImageErrorEventData>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>) => void) \| undefined` |
| `onErrorCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onInputCapture?` | `InputEventHandler<HTMLImageElement> \| undefined` |
| `onInvalid?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onInvalidCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onKeyPress?` | `KeyboardEventHandler<HTMLImageElement> \| undefined` |
| `onKeyPressCapture?` | `KeyboardEventHandler<HTMLImageElement> \| undefined` |
| `onLayout?` | `((event: Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<{ layout: Readonly<{ x: number; y: number; width: number; height: number; }>; }>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>) => unknown) \| undefined` |
| `onLoad?` | `((event: SyntheticEvent<HTMLImageElement, Event> \| Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<ImageLoadEventData>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>) => void) \| undefined` |
| `onLoadCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onLoadEnd?` | `(() => void) \| undefined` |
| `onLoadStart?` | `(() => void) \| undefined` |
| `onLoadStartCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onLoadedData?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onLoadedDataCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onLoadedMetadata?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onLoadedMetadataCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onMouseDownCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onMouseMoveCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onMouseOutCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onMouseOverCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onMouseUpCapture?` | `MouseEventHandler<HTMLImageElement> \| undefined` |
| `onPartialLoad?` | `(() => void) \| undefined` |
| `onPasteCapture?` | `ClipboardEventHandler<HTMLImageElement> \| undefined` |
| `onPause?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onPauseCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onPlay?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onPlayCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onPlaying?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onPlayingCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onProgress?` | `((event: Readonly<{ bubbles: boolean \| undefined; cancelable: boolean \| undefined; currentTarget: number \| ReactNativeElement; defaultPrevented: boolean \| undefined; dispatchConfig: Readonly<{ registrationName: string; }>; eventPhase: number \| undefined; preventDefault: () => void; isDefaultPrevented: () => boolean; stopPropagation: () => void; isPropagationStopped: () => boolean; isTrusted: boolean \| undefined; nativeEvent: Readonly<ImageProgressEventDataIOS>; persist: () => void; target: number \| ReactNativeElement \| undefined; timeStamp: number; type: string \| undefined; }>) => void) \| undefined` |
| `onProgressCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onRateChange?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onRateChangeCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onReset?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onResetCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onScrollCapture?` | `UIEventHandler<HTMLImageElement> \| undefined` |
| `onScrollEnd?` | `UIEventHandler<HTMLImageElement> \| undefined` |
| `onScrollEndCapture?` | `UIEventHandler<HTMLImageElement> \| undefined` |
| `onSeeked?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSeekedCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSeeking?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSeekingCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSelect?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSelectCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onStalled?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onStalledCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSubmit?` | `SubmitEventHandler<HTMLImageElement> \| undefined` |
| `onSubmitCapture?` | `SubmitEventHandler<HTMLImageElement> \| undefined` |
| `onSuspend?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onSuspendCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onTimeUpdate?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onTimeUpdateCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onToggle?` | `ToggleEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionCancel?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionCancelCapture?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionEnd?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionEndCapture?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionRun?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionRunCapture?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionStart?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onTransitionStartCapture?` | `TransitionEventHandler<HTMLImageElement> \| undefined` |
| `onVolumeChange?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onVolumeChangeCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onWaiting?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onWaitingCapture?` | `ReactEventHandler<HTMLImageElement> \| undefined` |
| `onWheelCapture?` | `WheelEventHandler<HTMLImageElement> \| undefined` |
| `part?` | `string \| undefined` |
| `popover?` | `"" \| "auto" \| "manual" \| "hint" \| undefined` |
| `popoverTarget?` | `string \| undefined` |
| `popoverTargetAction?` | `"hide" \| "show" \| "toggle" \| undefined` |
| `prefix?` | `string \| undefined` |
| `progressiveRenderingEnabled?` | `boolean \| undefined` |
| `property?` | `string \| undefined` |
| `radioGroup?` | `string \| undefined` |
| `referrerPolicy?` | `"no-referrer" \| "no-referrer-when-downgrade" \| "origin" \| "origin-when-cross-origin" \| "same-origin" \| "strict-origin" \| "strict-origin-when-cross-origin" \| "unsafe-url" \| undefined` |
| `resizeMethod?` | `"none" \| "scale" \| "resize" \| "auto" \| undefined` |
| `resizeMode?` | `ImageResizeMode \| undefined` |
| `resizeMultiplier?` | `number \| undefined` |
| `resource?` | `string \| undefined` |
| `results?` | `number \| undefined` |
| `rev?` | `string \| undefined` |
| `security?` | `string \| undefined` |
| `sizes?` | `string \| undefined` |
| `slot?` | `string \| undefined` |
| `source?` | `ImageSource \| undefined` |
| `spellCheck?` | `Booleanish \| undefined` |
| `src?` | `string \| number \| undefined` |
| `srcSet?` | `string \| undefined` |
| `style?` | `false \| void \| "" \| ViewStyle \| CSSProperties \| StylePiece \| (CSSProperties & ViewStyle) \| RegisteredStyle<LooseCombinedObjects<CSSProperties, ViewStyle>> \| readonly StyleProp<LooseCombinedObjects<CSSProperties, ViewStyle>>[] \| Readonly<Partial<ImageStyle>> \| readonly StyleProp<Readonly<Partial<ImageStyle>>>[] \| null \| undefined` |
| `suppressContentEditableWarning?` | `boolean \| undefined` |
| `suppressHydrationWarning?` | `boolean \| undefined` |
| `tintColor?` | `____ColorValue_Internal \| undefined` |
| `title?` | `string \| undefined` |
| `typeof?` | `string \| undefined` |
| `unselectable?` | `"off" \| "on" \| undefined` |
| `useMap?` | `string \| undefined` |
| `vocab?` | `string \| undefined` |
| Excluded inherited properties | `download`, `onScrollShouldSetResponder`, `onScrollShouldSetResponderCapture`, `onSelectionChangeShouldSetResponder`, `onSelectionChangeShouldSetResponderCapture` |

## `thestralui/menu:Menu.ScrollView`, `thestralui/native:Menu.ScrollView`, `thestralui/unstyled:Menu.ScrollView`, `thestralui/web:Menu.ScrollView`, `thestralui:Menu.ScrollView`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `StickyHeaderComponent?` | `StickyHeaderComponentType \| undefined` |
| `alwaysBounceHorizontal?` | `boolean \| undefined` |
| `alwaysBounceVertical?` | `boolean \| undefined` |
| `automaticallyAdjustContentInsets?` | `boolean \| undefined` |
| `automaticallyAdjustKeyboardInsets?` | `boolean \| undefined` |
| `automaticallyAdjustsScrollIndicatorInsets?` | `boolean \| undefined` |
| `bounces?` | `boolean \| undefined` |
| `bouncesZoom?` | `boolean \| undefined` |
| `canCancelContentTouches?` | `boolean \| undefined` |
| `centerContent?` | `boolean \| undefined` |
| `contentContainerStyle?` | `StyleProp<LooseCombinedObjects<CSSProperties, ViewStyle>>` |
| `contentInset?` | `Readonly<{ bottom?: number \| undefined; left?: number \| undefined; right?: number \| undefined; top?: number \| undefined; }> \| undefined` |
| `contentInsetAdjustmentBehavior?` | `"always" \| "never" \| "automatic" \| "scrollableAxes" \| undefined` |
| `contentOffset?` | `Readonly<{ x: number; y: number; }> \| undefined` |
| `decelerationRate?` | `DecelerationRateType \| undefined` |
| `directionalLockEnabled?` | `boolean \| undefined` |
| `disableIntervalMomentum?` | `boolean \| undefined` |
| `disableScrollViewPanResponder?` | `boolean \| undefined` |
| `endFillColor?` | `____ColorValue_Internal \| undefined` |
| `experimental_endDraggingSensitivityMultiplier?` | `number \| undefined` |
| `fadingEdgeLength?` | `number \| { start: number; end: number; } \| undefined` |
| `focusable?` | `boolean \| undefined` |
| `horizontal?` | `boolean \| undefined` |
| `indicatorStyle?` | `"black" \| "white" \| "default" \| undefined` |
| `innerViewRef?` | `Ref<InnerViewInstance> \| undefined` |
| `invertStickyHeaders?` | `boolean \| undefined` |
| `key?` | `Key \| null \| undefined` |
| `keyboardDismissMode?` | `"none" \| "interactive" \| "on-drag" \| undefined` |
| `keyboardShouldPersistTaps?` | `boolean \| "always" \| "never" \| "handled" \| undefined` |
| `maintainVisibleContentPosition?` | `Readonly<{ minIndexForVisible: number; autoscrollToTopThreshold?: number \| undefined; }> \| undefined` |
| `maximumZoomScale?` | `number \| undefined` |
| `minimumZoomScale?` | `number \| undefined` |
| `nestedScrollEnabled?` | `boolean \| undefined` |
| `onContentSizeChange?` | `((contentWidth: number, contentHeight: number) => void) \| undefined` |
| `onKeyboardDidHide?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onKeyboardDidShow?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onKeyboardWillHide?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onKeyboardWillShow?` | `((event: KeyboardEvent) => void) \| undefined` |
| `onMomentumScrollBegin?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onMomentumScrollEnd?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScroll?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScrollBeginDrag?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScrollEndDrag?` | `((event: WebScrollEvent) => void) \| undefined` |
| `onScrollToTop?` | `((event: WebScrollEvent) => void) \| undefined` |
| `overScrollMode?` | `"auto" \| "always" \| "never" \| undefined` |
| `pagingEnabled?` | `boolean \| undefined` |
| `persistentScrollbar?` | `boolean \| undefined` |
| `pinchGestureEnabled?` | `boolean \| undefined` |
| `ref?` | `Ref<ScrollViewRef> \| undefined` |
| `refreshControl?` | `ReactElement<{ style?: StyleProp<LooseCombinedObjects<CSSProperties, ViewStyle>>; }, string \| JSXElementConstructor<any>> \| undefined` |
| `scrollEnabled?` | `boolean \| undefined` |
| `scrollEventThrottle?` | `number \| undefined` |
| `scrollIndicatorInsets?` | `Readonly<{ bottom?: number \| undefined; left?: number \| undefined; right?: number \| undefined; top?: number \| undefined; }> \| undefined` |
| `scrollPerfTag?` | `string \| undefined` |
| `scrollToOverflowEnabled?` | `boolean \| undefined` |
| `scrollViewRef?` | `Ref<ScrollViewInstance> \| undefined` |
| `scrollsChildToFocus?` | `boolean \| undefined` |
| `scrollsToTop?` | `boolean \| undefined` |
| `showsHorizontalScrollIndicator?` | `boolean \| undefined` |
| `showsVerticalScrollIndicator?` | `boolean \| undefined` |
| `snapToAlignment?` | `"center" \| "start" \| "end" \| undefined` |
| `snapToEnd?` | `boolean \| undefined` |
| `snapToInterval?` | `number \| undefined` |
| `snapToOffsets?` | `readonly number[] \| undefined` |
| `snapToStart?` | `boolean \| undefined` |
| `stickyHeaderHiddenOnScroll?` | `boolean \| undefined` |
| `stickyHeaderIndices?` | `readonly number[] \| undefined` |
| `zoomScale?` | `number \| undefined` |
| `children` | `ReactNode` |
| Excluded inherited properties | `children` |

## `thestralui/native:NativeMenuContext`, `thestralui/native:NativeMenuContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `boolean` |

## `thestralui/native:NativeMenuContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: boolean) => ReactNode` |
