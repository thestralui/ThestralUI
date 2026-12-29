# select public props

## `thestralui/native:ForwardSelectContext`, `thestralui/unstyled:ForwardSelectContext`, `thestralui/web:ForwardSelectContext`, `thestralui:ForwardSelectContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `context` | `SelectContextValue` |
| `itemContext` | `SelectItemParentContextValue` |

## `thestralui/native:Select`, `thestralui/native:Select.Root`, `thestralui/native:SelectRoot`, `thestralui/select:Select`, `thestralui/select:Select.Root`, `thestralui/select:SelectRoot`, `thestralui/web:Select`, `thestralui/web:Select.Root`, `thestralui/web:SelectRoot`, `thestralui:Select`, `thestralui:Select.Root`, `thestralui:SelectRoot`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `defaultValue?` | `SelectValueForMode<Value, Multiple> \| undefined` |
| `dir?` | `SelectDirection \| undefined` |
| `disablePreventBodyScroll?` | `boolean \| undefined` |
| `form?` | `string \| undefined` |
| `id?` | `string \| undefined` |
| `lazyMount?` | `boolean \| undefined` |
| `multiple?` | `Multiple \| undefined` |
| `name?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onActiveChange?` | `((value: string, details: SelectActiveChangeDetails) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean, details: SelectOpenChangeDetails) => void) \| undefined` |
| `onValueChange?` | `((value: SelectValueForMode<Value, Multiple>, details: SelectValueChangeDetails) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `renderValue?` | `((value: SelectValueForMode<Value, Multiple>) => ReactNode) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `SelectSize \| undefined` |
| `value?` | `SelectValueForMode<Value, Multiple> \| undefined` |
| `zIndex?` | `number \| undefined` |

## `thestralui/native:Select.Adapt`, `thestralui/select:Select.Adapt`, `thestralui/unstyled:Select.Adapt`, `thestralui/web:Select.Adapt`, `thestralui:Select.Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `thestralui/native:Select.Content`, `thestralui/select:Select.Content`, `thestralui/unstyled:Select.Content`, `thestralui/web:Select.Content`, `thestralui:Select.Content`

| Property | Type |
| --- | --- |
| `asChild?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `focusOnIdle?` | `number \| boolean \| { min?: number \| undefined; max?: number \| undefined; } \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `noFocus?` | `boolean \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:Select.FocusScope`, `thestralui/select:Select.FocusScope`, `thestralui/unstyled:Select.FocusScope`, `thestralui/web:Select.FocusScope`, `thestralui:Select.FocusScope`

| Property | Type |
| --- | --- |
| `__scopeFocusScope?` | `Scope` |
| `children?` | `ReactNode` |
| `enabled?` | `boolean \| undefined` |
| `focusOnIdle?` | `number \| boolean \| { min?: number \| undefined; max?: number \| undefined; } \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `noFocus?` | `boolean \| undefined` |
| `onMountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onUnmountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `trapped?` | `boolean \| undefined` |

## `thestralui/native:Select.Group`, `thestralui/native:Select.Indicator`, `thestralui/native:Select.ItemIndicator`, `thestralui/native:Select.ScrollDownButton`, `thestralui/native:Select.ScrollUpButton`, `thestralui/native:SelectGroup`, `thestralui/native:SelectIndicator`, `thestralui/native:SelectItemIndicator`, `thestralui/native:SelectScrollDownButton`, `thestralui/native:SelectScrollUpButton`, `thestralui/select:Select.Group`, `thestralui/select:Select.Indicator`, `thestralui/select:Select.ItemIndicator`, `thestralui/select:Select.ScrollDownButton`, `thestralui/select:Select.ScrollUpButton`, `thestralui/select:SelectGroup`, `thestralui/select:SelectIndicator`, `thestralui/select:SelectItemIndicator`, `thestralui/select:SelectScrollDownButton`, `thestralui/select:SelectScrollUpButton`, `thestralui/unstyled:Select.Group`, `thestralui/unstyled:Select.ItemIndicator`, `thestralui/unstyled:Select.ScrollDownButton`, `thestralui/unstyled:Select.ScrollUpButton`, `thestralui/unstyled:Select.Trigger`, `thestralui/unstyled:Select.Indicator`, `thestralui/unstyled:SelectGroup`, `thestralui/unstyled:SelectIndicator`, `thestralui/unstyled:SelectItemIndicator`, `thestralui/unstyled:SelectScrollDownButton`, `thestralui/unstyled:SelectScrollUpButton`, `thestralui/unstyled:SelectTrigger`, `thestralui/web:Select.Group`, `thestralui/web:Select.Indicator`, `thestralui/web:Select.ItemIndicator`, `thestralui/web:Select.ScrollDownButton`, `thestralui/web:Select.ScrollUpButton`, `thestralui/web:SelectGroup`, `thestralui/web:SelectIndicator`, `thestralui/web:SelectItemIndicator`, `thestralui/web:SelectScrollDownButton`, `thestralui/web:SelectScrollUpButton`, `thestralui:Select.Group`, `thestralui:Select.Indicator`, `thestralui:Select.ItemIndicator`, `thestralui:Select.ScrollDownButton`, `thestralui:Select.ScrollUpButton`, `thestralui:SelectGroup`, `thestralui:SelectIndicator`, `thestralui:SelectItemIndicator`, `thestralui:SelectScrollDownButton`, `thestralui:SelectScrollUpButton`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/native:Select.Icon`, `thestralui/native:SelectIcon`, `thestralui/select:Select.Icon`, `thestralui/select:SelectIcon`, `thestralui/web:Select.Icon`, `thestralui/web:SelectIcon`, `thestralui:Select.Icon`, `thestralui:SelectIcon`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui/native:Select.Item`, `thestralui/native:SelectItem`, `thestralui/select:Select.Item`, `thestralui/select:SelectItem`, `thestralui/web:Select.Item`, `thestralui/web:SelectItem`, `thestralui:Select.Item`, `thestralui:SelectItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |
| `textValue?` | `string \| undefined` |
| `value` | `string` |

## `thestralui/native:Select.ItemText`, `thestralui/native:Select.Label`, `thestralui/native:SelectItemText`, `thestralui/native:SelectLabel`, `thestralui/select:Select.ItemText`, `thestralui/select:Select.Label`, `thestralui/select:SelectItemText`, `thestralui/select:SelectLabel`, `thestralui/web:Select.ItemText`, `thestralui/web:Select.Label`, `thestralui/web:SelectItemText`, `thestralui/web:SelectLabel`, `thestralui:Select.ItemText`, `thestralui:Select.Label`, `thestralui:SelectItemText`, `thestralui:SelectLabel`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui/native:Select.Separator`, `thestralui/native:SelectGroupFrame`, `thestralui/native:SelectIndicatorFrame`, `thestralui/native:SelectItemFrame`, `thestralui/native:SelectItemIndicatorFrame`, `thestralui/native:SelectScrollButtonFrame`, `thestralui/native:SelectSeparator`, `thestralui/native:SelectTriggerFrame`, `thestralui/native:SelectViewportFrame`, `thestralui/select:Select.Separator`, `thestralui/select:SelectSeparator`, `thestralui/unstyled:Select.Icon`, `thestralui/unstyled:Select.Separator`, `thestralui/unstyled:SelectGroupFrame`, `thestralui/unstyled:SelectIcon`, `thestralui/unstyled:SelectIndicatorFrame`, `thestralui/unstyled:SelectItemFrame`, `thestralui/unstyled:SelectItemIndicatorFrame`, `thestralui/unstyled:SelectScrollButtonFrame`, `thestralui/unstyled:SelectSeparator`, `thestralui/unstyled:SelectTriggerFrame`, `thestralui/unstyled:SelectViewportFrame`, `thestralui/web:Select.Separator`, `thestralui/web:SelectGroupFrame`, `thestralui/web:SelectIndicatorFrame`, `thestralui/web:SelectItemFrame`, `thestralui/web:SelectItemIndicatorFrame`, `thestralui/web:SelectScrollButtonFrame`, `thestralui/web:SelectSeparator`, `thestralui/web:SelectTriggerFrame`, `thestralui/web:SelectViewportFrame`, `thestralui:Select.Separator`, `thestralui:SelectGroupFrame`, `thestralui:SelectIndicatorFrame`, `thestralui:SelectItemFrame`, `thestralui:SelectItemIndicatorFrame`, `thestralui:SelectScrollButtonFrame`, `thestralui:SelectSeparator`, `thestralui:SelectTriggerFrame`, `thestralui:SelectViewportFrame`

Inherits [thestralui:View](../../shared/base-view.generated.md).


## `thestralui/native:Select.Trigger`, `thestralui/native:SelectTrigger`, `thestralui/select:Select.Trigger`, `thestralui/select:SelectTrigger`, `thestralui/web:Select.Trigger`, `thestralui/web:SelectTrigger`, `thestralui:Select.Trigger`, `thestralui:SelectTrigger`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui/native:Select.Value`, `thestralui/native:SelectValue`, `thestralui/select:Select.Value`, `thestralui/select:SelectValue`, `thestralui/web:Select.Value`, `thestralui/web:SelectValue`, `thestralui:Select.Value`, `thestralui:SelectValue`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `placeholder?` | `ReactNode` |
| `scope?` | `string \| undefined` |
| `separator?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui/native:Select.Viewport`, `thestralui/native:SelectViewport`, `thestralui/select:Select.Viewport`, `thestralui/select:SelectViewport`, `thestralui/unstyled:Select.Viewport`, `thestralui/unstyled:SelectViewport`, `thestralui/web:Select.Viewport`, `thestralui/web:SelectViewport`, `thestralui:Select.Viewport`, `thestralui:SelectViewport`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `disableScroll?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |

## `thestralui/native:SelectItemContextProvider`, `thestralui/unstyled:SelectItemContextProvider`, `thestralui/web:SelectItemContextProvider`, `thestralui:SelectItemContextProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `isSelected?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `textId?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| `value?` | `string \| undefined` |
| `value` | `SelectItemContextValue` |

## `thestralui/native:SelectItemParentProvider`, `thestralui/unstyled:SelectItemParentProvider`, `thestralui/web:SelectItemParentProvider`, `thestralui:SelectItemParentProvider`

| Property | Type |
| --- | --- |
| `activeIndexRef?` | `MutableRefObject<number \| null> \| undefined` |
| `activeIndexSubscribe?` | `EmitterSubscriber<number \| null> \| undefined` |
| `adaptScope?` | `string \| undefined` |
| `allowMouseUpRef?` | `MutableRefObject<boolean> \| undefined` |
| `allowSelectRef?` | `MutableRefObject<boolean> \| undefined` |
| `changeNativeValue?` | `((value: SelectSelection, event: unknown) => void) \| undefined` |
| `children?` | `ReactNode` |
| `dataRef?` | `MutableRefObject<ContextData> \| undefined` |
| `form?` | `string \| undefined` |
| `getItemProps?` | `((userProps?: HTMLProps<HTMLSpanElement> \| undefined) => any) \| undefined` |
| `id?` | `string \| undefined` |
| `lastPointerRef?` | `MutableRefObject<{ x: number; y: number; }> \| undefined` |
| `listRef?` | `MutableRefObject<(HTMLSpanElement \| null)[]> \| undefined` |
| `mode?` | `SelectMode \| undefined` |
| `moveActive?` | `((direction: 1 \| -1, event?: unknown) => void) \| undefined` |
| `name?` | `string \| undefined` |
| `registry?` | `{ subscribe(listener: () => void): () => void; registerItem: (item: Omit<SelectRegisteredItem, "id">) => SelectItemRegistration; registerLabel: (value: string, label: ReactNode, textValue?: string \| undefined) => () => void; getItems: () => SelectRegisteredItem[]; getItem: (value: string) => SelectRegisteredItem \| undefined; getIndex: (value: string) => number; getNodes: () => any[]; firstEnabledIndex: () => number; nextEnabledIndex: (fromIndex: number \| null, direction: 1 \| -1) => number; findTypeaheadIndex: (search: string, fromIndex: number \| null) => number; getDisabledIndices: () => number[]; getTypeaheadLabels: () => string[]; } \| undefined` |
| `requestOpenChange?` | `((open: boolean, details: SelectOpenChangeDetails) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `scopeName?` | `string \| undefined` |
| `search?` | `((text: string, event?: unknown) => void) \| undefined` |
| `selectTimeoutRef?` | `MutableRefObject<any> \| undefined` |
| `selectValue?` | `((value: string, details: SelectValueChangeDetails) => void) \| undefined` |
| `selectedIndex?` | `number \| undefined` |
| `selectedValues?` | `string[] \| undefined` |
| `setActiveIndex?` | `((index: number \| null, details?: SelectActiveChangeDetails \| undefined) => void) \| undefined` |
| `shouldRenderWebNative?` | `boolean \| undefined` |
| `size?` | `string \| boolean \| undefined` |
| `value` | `SelectItemParentContextValue` |

## `thestralui/native:SelectItemTextFrame`, `thestralui/native:SelectLabelFrame`, `thestralui/native:SelectValueFrame`, `thestralui/unstyled:SelectItemTextFrame`, `thestralui/unstyled:SelectLabelFrame`, `thestralui/unstyled:SelectValueFrame`, `thestralui/web:SelectItemTextFrame`, `thestralui/web:SelectLabelFrame`, `thestralui/web:SelectValueFrame`, `thestralui:SelectItemTextFrame`, `thestralui:SelectLabelFrame`, `thestralui:SelectValueFrame`

Inherits [thestralui:Text](../../shared/base-text.generated.md).


## `thestralui/native:SelectNativeComponentContext`, `thestralui/native:SelectNativeComponentContext.Provider`, `thestralui/unstyled:SelectNativeComponentContext`, `thestralui/unstyled:SelectNativeComponentContext.Provider`, `thestralui/web:SelectNativeComponentContext`, `thestralui/web:SelectNativeComponentContext.Provider`, `thestralui:SelectNativeComponentContext`, `thestralui:SelectNativeComponentContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `ComponentType<any> \| null` |

## `thestralui/native:SelectNativeComponentContext.Consumer`, `thestralui/unstyled:SelectNativeComponentContext.Consumer`, `thestralui/web:SelectNativeComponentContext.Consumer`, `thestralui:SelectNativeComponentContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: ComponentType<any> \| null) => ReactNode` |

## `thestralui/native:SelectProvider`, `thestralui/unstyled:SelectProvider`, `thestralui/web:SelectProvider`, `thestralui:SelectProvider`

| Property | Type |
| --- | --- |
| `activeIndexRef?` | `MutableRefObject<number \| null> \| undefined` |
| `adaptScope?` | `string \| undefined` |
| `blockSelection?` | `boolean \| undefined` |
| `canScrollDown?` | `boolean \| undefined` |
| `canScrollUp?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `controlledScrolling?` | `boolean \| undefined` |
| `dir?` | `SelectDirection \| undefined` |
| `disablePreventBodyScroll?` | `boolean \| undefined` |
| `downArrowRef?` | `MutableRefObject<HTMLDivElement \| null> \| undefined` |
| `fallback?` | `boolean \| undefined` |
| `floatingContext?` | `FloatingContext<Element> \| undefined` |
| `floatingPosition?` | `{ position: "absolute" \| "fixed"; top: number \| ""; left: number \| ""; } \| undefined` |
| `interactions?` | `{ getReferenceProps: (userProps?: HTMLProps<Element> \| undefined) => any; getFloatingProps: (userProps?: HTMLProps<HTMLSpanElement> \| undefined) => any; } \| undefined` |
| `lazyMount?` | `boolean \| undefined` |
| `mode?` | `SelectMode \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onSheetViewportIdChange?` | `((id: string \| undefined) => void) \| undefined` |
| `onValueNodeChange?` | `((node: HTMLSpanElement) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `renderValue?` | `((value: any) => ReactNode) \| undefined` |
| `scope?` | `string \| undefined` |
| `scopeName?` | `string \| undefined` |
| `selectedIndex?` | `number \| undefined` |
| `selectedValues?` | `string[] \| undefined` |
| `setActiveIndex?` | `((index: number \| null, details?: SelectActiveChangeDetails \| undefined) => void) \| undefined` |
| `sheetViewportId?` | `string \| undefined` |
| `upArrowRef?` | `MutableRefObject<HTMLDivElement \| null> \| undefined` |
| `update?` | `(() => void) \| undefined` |
| `updateScrollArrows?` | `(() => void) \| undefined` |
| `value?` | `SelectSelection \| undefined` |
| `valueNode?` | `Element \| null \| undefined` |
| `value` | `SelectContextValue` |

## `thestralui/native:SelectZIndexContext`, `thestralui/native:SelectZIndexContext.Provider`, `thestralui/unstyled:SelectZIndexContext`, `thestralui/unstyled:SelectZIndexContext.Provider`, `thestralui/web:SelectZIndexContext`, `thestralui/web:SelectZIndexContext.Provider`, `thestralui:SelectZIndexContext`, `thestralui:SelectZIndexContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `number \| undefined` |

## `thestralui/native:SelectZIndexContext.Consumer`, `thestralui/unstyled:SelectZIndexContext.Consumer`, `thestralui/web:SelectZIndexContext.Consumer`, `thestralui:SelectZIndexContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: number \| undefined) => ReactNode` |

## `thestralui/unstyled:Select`, `thestralui/unstyled:Select.Root`, `thestralui/unstyled:SelectRoot`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `defaultOpen?` | `boolean \| undefined` |
| `defaultValue?` | `SelectValueForMode<Value, Multiple> \| undefined` |
| `dir?` | `SelectDirection \| undefined` |
| `disablePreventBodyScroll?` | `boolean \| undefined` |
| `form?` | `string \| undefined` |
| `id?` | `string \| undefined` |
| `lazyMount?` | `boolean \| undefined` |
| `multiple?` | `Multiple \| undefined` |
| `name?` | `string \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onActiveChange?` | `((value: string, details: SelectActiveChangeDetails) => void) \| undefined` |
| `onOpenChange?` | `((open: boolean, details: SelectOpenChangeDetails) => void) \| undefined` |
| `onValueChange?` | `((value: SelectValueForMode<Value, Multiple>, details: SelectValueChangeDetails) => void) \| undefined` |
| `open?` | `boolean \| undefined` |
| `renderValue?` | `((value: SelectValueForMode<Value, Multiple>) => ReactNode) \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `string \| boolean \| undefined` |
| `value?` | `SelectValueForMode<Value, Multiple> \| undefined` |
| `zIndex?` | `number \| undefined` |

## `thestralui/unstyled:Select.Item`, `thestralui/unstyled:SelectItem`

Inherits [thestralui:View](../../shared/base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| `value` | `string` |

## `thestralui/unstyled:Select.ItemText`, `thestralui/unstyled:Select.Label`, `thestralui/unstyled:SelectItemText`, `thestralui/unstyled:SelectLabel`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `thestralui/unstyled:Select.Value`, `thestralui/unstyled:SelectValue`

Inherits [thestralui:Text](../../shared/base-text.generated.md).

| Property | Type |
| --- | --- |
| `placeholder?` | `ReactNode` |
| `scope?` | `string \| undefined` |
| `separator?` | `string \| undefined` |
