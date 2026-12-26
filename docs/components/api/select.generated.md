# select public props

## `@thestralui/select:ForwardSelectContext`, `@thestralui/ui:ForwardSelectContext`, `thestralui:ForwardSelectContext`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `context` | `SelectContextValue` |
| `itemContext` | `SelectItemParentContextValue` |

## `@thestralui/select:Select`, `@thestralui/select:Select.Root`, `@thestralui/select:SelectRoot`, `@thestralui/ui:Select`, `@thestralui/ui:Select.Root`, `@thestralui/ui:SelectRoot`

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

## `@thestralui/select:Select.Adapt`, `@thestralui/ui:Select.Adapt`, `thestralui:Select.Adapt`

| Property | Type |
| --- | --- |
| `platform?` | `AdaptPlatform \| undefined` |
| `scope?` | `string \| undefined` |
| `when?` | `AdaptWhen \| undefined` |
| `children` | `Element \| ((contents: ReactNode, adapt: AdaptRenderState<unknown>) => ReactNode)` |

## `@thestralui/select:Select.Content`, `@thestralui/ui:Select.Content`, `thestralui:Select.Content`

| Property | Type |
| --- | --- |
| `asChild?` | `boolean \| undefined` |
| `children?` | `ReactNode` |
| `enabled?` | `boolean \| undefined` |
| `focusOnIdle?` | `number \| boolean \| { min?: number \| undefined; max?: number \| undefined; } \| undefined` |
| `forceUnmount?` | `boolean \| undefined` |
| `loop?` | `boolean \| undefined` |
| `noFocus?` | `boolean \| undefined` |
| `onEscapeKeyDown?` | `((details: ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>) => void) \| undefined` |
| `onFocusOutside?` | `((details: FocusOutsideDetails) => void) \| undefined` |
| `onInteractOutside?` | `((details: InteractOutsideDetails) => void) \| undefined` |
| `onMountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"trigger-focus", Event>) => void) \| undefined` |
| `onPointerDownOutside?` | `((details: PointerDownOutsideDetails) => void) \| undefined` |
| `onUnmountAutoFocus?` | `((details: ThestralUIChangeEventDetails<"focus-out", Event>) => void) \| undefined` |
| `scope?` | `string \| undefined` |
| `trapped?` | `boolean \| undefined` |

## `@thestralui/select:Select.Group`, `@thestralui/select:Select.ItemIndicator`, `@thestralui/select:Select.ScrollDownButton`, `@thestralui/select:Select.ScrollUpButton`, `@thestralui/select:Select.Trigger`, `@thestralui/select:Select.Indicator`, `@thestralui/select:SelectGroup`, `@thestralui/select:SelectIndicator`, `@thestralui/select:SelectItemIndicator`, `@thestralui/select:SelectScrollDownButton`, `@thestralui/select:SelectScrollUpButton`, `@thestralui/select:SelectTrigger`, `@thestralui/ui:Select.Group`, `@thestralui/ui:Select.ItemIndicator`, `@thestralui/ui:Select.ScrollDownButton`, `@thestralui/ui:Select.ScrollUpButton`, `@thestralui/ui:Select.Trigger`, `@thestralui/ui:Select.Indicator`, `@thestralui/ui:SelectGroup`, `@thestralui/ui:SelectIndicator`, `@thestralui/ui:SelectItemIndicator`, `@thestralui/ui:SelectScrollDownButton`, `@thestralui/ui:SelectScrollUpButton`, `@thestralui/ui:SelectTrigger`, `thestralui:Select.Group`, `thestralui:Select.Indicator`, `thestralui:Select.ItemIndicator`, `thestralui:Select.ScrollDownButton`, `thestralui:Select.ScrollUpButton`, `thestralui:SelectGroup`, `thestralui:SelectIndicator`, `thestralui:SelectItemIndicator`, `thestralui:SelectScrollDownButton`, `thestralui:SelectScrollUpButton`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/select:Select.Icon`, `@thestralui/select:Select.Separator`, `@thestralui/select:SelectGroupFrame`, `@thestralui/select:SelectIcon`, `@thestralui/select:SelectIndicatorFrame`, `@thestralui/select:SelectItemFrame`, `@thestralui/select:SelectItemIndicatorFrame`, `@thestralui/select:SelectScrollButtonFrame`, `@thestralui/select:SelectSeparator`, `@thestralui/select:SelectTriggerFrame`, `@thestralui/select:SelectViewportFrame`, `@thestralui/ui:Select.Icon`, `@thestralui/ui:Select.Separator`, `@thestralui/ui:SelectGroupFrame`, `@thestralui/ui:SelectIcon`, `@thestralui/ui:SelectIndicatorFrame`, `@thestralui/ui:SelectItemFrame`, `@thestralui/ui:SelectItemIndicatorFrame`, `@thestralui/ui:SelectScrollButtonFrame`, `@thestralui/ui:SelectSeparator`, `@thestralui/ui:SelectTriggerFrame`, `@thestralui/ui:SelectViewportFrame`, `thestralui:Select.Separator`, `thestralui:SelectGroupFrame`, `thestralui:SelectIndicatorFrame`, `thestralui:SelectItemFrame`, `thestralui:SelectItemIndicatorFrame`, `thestralui:SelectScrollButtonFrame`, `thestralui:SelectSeparator`, `thestralui:SelectTriggerFrame`, `thestralui:SelectViewportFrame`

Inherits [thestralui:View](base-view.generated.md).


## `@thestralui/select:Select.Item`, `@thestralui/select:SelectItem`, `@thestralui/ui:Select.Item`, `@thestralui/ui:SelectItem`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| `value` | `string` |

## `@thestralui/select:Select.ItemText`, `@thestralui/select:Select.Label`, `@thestralui/select:SelectItemText`, `@thestralui/select:SelectLabel`, `@thestralui/ui:Select.ItemText`, `@thestralui/ui:Select.Label`, `@thestralui/ui:SelectItemText`, `@thestralui/ui:SelectLabel`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |

## `@thestralui/select:Select.Value`, `@thestralui/select:SelectValue`, `@thestralui/ui:Select.Value`, `@thestralui/ui:SelectValue`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `placeholder?` | `ReactNode` |
| `scope?` | `string \| undefined` |
| `separator?` | `string \| undefined` |

## `@thestralui/select:Select.Viewport`, `@thestralui/select:SelectViewport`, `@thestralui/ui:Select.Viewport`, `@thestralui/ui:SelectViewport`, `thestralui:Select.Viewport`, `thestralui:SelectViewport`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `disableScroll?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `size?` | `string \| boolean \| undefined` |

## `@thestralui/select:Select.FocusScope`, `@thestralui/ui:Select.FocusScope`, `thestralui:Select.FocusScope`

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

## `@thestralui/select:SelectItemContextProvider`, `@thestralui/ui:SelectItemContextProvider`, `thestralui:SelectItemContextProvider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `isSelected?` | `boolean \| undefined` |
| `scope?` | `string \| undefined` |
| `textId?` | `string \| undefined` |
| `textValue?` | `string \| undefined` |
| `value?` | `string \| undefined` |
| `value` | `SelectItemContextValue` |

## `@thestralui/select:SelectItemParentProvider`, `@thestralui/ui:SelectItemParentProvider`, `thestralui:SelectItemParentProvider`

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
| `getItemProps?` | `((userProps?: HTMLProps<HTMLElement> \| undefined) => any) \| undefined` |
| `id?` | `string \| undefined` |
| `lastPointerRef?` | `MutableRefObject<{ x: number; y: number; }> \| undefined` |
| `listRef?` | `MutableRefObject<(HTMLElement \| null)[]> \| undefined` |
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

## `@thestralui/select:SelectItemTextFrame`, `@thestralui/select:SelectLabelFrame`, `@thestralui/select:SelectValueFrame`, `@thestralui/ui:SelectItemTextFrame`, `@thestralui/ui:SelectLabelFrame`, `@thestralui/ui:SelectValueFrame`, `thestralui:SelectItemTextFrame`, `thestralui:SelectLabelFrame`, `thestralui:SelectValueFrame`

Inherits [thestralui:Text](base-text.generated.md).


## `@thestralui/select:SelectNativeComponentContext`, `@thestralui/select:SelectNativeComponentContext.Provider`, `@thestralui/ui:SelectNativeComponentContext`, `@thestralui/ui:SelectNativeComponentContext.Provider`, `thestralui:SelectNativeComponentContext`, `thestralui:SelectNativeComponentContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `ComponentType<any> \| null` |

## `@thestralui/select:SelectNativeComponentContext.Consumer`, `@thestralui/ui:SelectNativeComponentContext.Consumer`, `thestralui:SelectNativeComponentContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: ComponentType<any> \| null) => ReactNode` |

## `@thestralui/select:SelectProvider`, `@thestralui/ui:SelectProvider`, `thestralui:SelectProvider`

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
| `interactions?` | `{ getReferenceProps: (userProps?: HTMLProps<Element> \| undefined) => any; getFloatingProps: (userProps?: HTMLProps<HTMLElement> \| undefined) => any; } \| undefined` |
| `lazyMount?` | `boolean \| undefined` |
| `mode?` | `SelectMode \| undefined` |
| `native?` | `NativeValue \| undefined` |
| `onSheetViewportIdChange?` | `((id: string \| undefined) => void) \| undefined` |
| `onValueNodeChange?` | `((node: HTMLElement) => void) \| undefined` |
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

## `@thestralui/select:SelectZIndexContext`, `@thestralui/select:SelectZIndexContext.Provider`, `@thestralui/ui:SelectZIndexContext`, `@thestralui/ui:SelectZIndexContext.Provider`, `thestralui:SelectZIndexContext`, `thestralui:SelectZIndexContext.Provider`

| Property | Type |
| --- | --- |
| `children?` | `ReactNode` |
| `value` | `number \| undefined` |

## `@thestralui/select:SelectZIndexContext.Consumer`, `@thestralui/ui:SelectZIndexContext.Consumer`, `thestralui:SelectZIndexContext.Consumer`

| Property | Type |
| --- | --- |
| `children` | `(value: number \| undefined) => ReactNode` |

## `thestralui:Select`, `thestralui:Select.Root`, `thestralui:SelectRoot`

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

## `thestralui:Select.Icon`, `thestralui:SelectIcon`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui:Select.Item`, `thestralui:SelectItem`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |
| `textValue?` | `string \| undefined` |
| `value` | `string` |

## `thestralui:Select.ItemText`, `thestralui:Select.Label`, `thestralui:SelectItemText`, `thestralui:SelectLabel`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui:Select.Trigger`, `thestralui:SelectTrigger`

Inherits [thestralui:View](base-view.generated.md).

| Property | Type |
| --- | --- |
| `scope?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |

## `thestralui:Select.Value`, `thestralui:SelectValue`

Inherits [thestralui:Text](base-text.generated.md).

| Property | Type |
| --- | --- |
| `placeholder?` | `ReactNode` |
| `scope?` | `string \| undefined` |
| `separator?` | `string \| undefined` |
| `size?` | `FlatStyleValue<NonNullable<SelectSize \| undefined>> \| undefined` |
