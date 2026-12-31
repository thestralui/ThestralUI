import { createComponent } from '../../../styling/createComponent'
import { htmlTemplates } from '../../../styling/html/htmlHosts'
import {
  htmlHostConfig,
  htmlStaticConfig,
  htmlTextStaticConfig,
} from '../../../styling/html/htmlStaticConfig'
import { selectValue } from '../../../runtime/ports/select-field'
import { optionLayout } from '../../../runtime/ports/select-layout'
import { guardDrawnControl } from '../../../runtime/ports/control-mode'
import {
  Adapt,
  AdaptParent,
  useAdaptIsActive,
} from '../../../behaviors/layering/adapt/Adapt'
import { useComposedRefs } from '../../../runtime/refs'
import {
  isIos,
  isWeb as runtimeIsWeb,
  useIsomorphicLayoutEffect,
} from '../../../runtime/environment'
import type { GetProps } from '../../../styling/types/types'
import type { ThestralUIChangeEventDetails } from '../../../styling/eventDetails'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createStyledContext } from '../../../styling/createStyledContext'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useEvent } from '../../../runtime/event'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { selectMessages } from '../../../behaviors/messages/en'
import { View } from '../../../styling/types/native-view'
import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { FocusScopeController } from '../../../behaviors/focus/scope/FocusScopeController'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { LabelFrame } from '../../typography/label'
import { useControllableState } from '../../../hooks/use-controllable-state'
import type { ControllableStateSetter } from '../../../hooks/use-controllable-state'
import * as React from 'react'
import {
  SelectItemParentProvider,
  SelectNativeComponentContext,
  SelectProvider,
  SelectZIndexContext,
  useSelectContext,
  useSelectItemParentContext,
} from './select.context'
import { SelectContent } from './select-content'
import { NativeSelectValue, SelectInlineImpl, useNativeSelectLabel } from './select-impl'
import {
  collectiblePart,
  NativeTriggerContext,
  type NativeTriggerState,
} from './native-select-parts'
import { NativeSelectPicker, useRenderedSelectValue } from './native-select-picker'
import { SelectItem, useSelectItemContext } from './select-item'
import { SelectItemText } from './select-item-text'
import { SelectScrollDownButton, SelectScrollUpButton } from './select-scroll-button'
import { SelectTrigger } from './select-trigger'
import { SelectViewport } from './select-viewport'
import {
  activeChangeDetails,
  getSelectLabelText,
  createSelectItemRegistry,
  toggleSelectedValue,
  getInitialActiveIndex,
  getSelectionAnchorIndex,
  normalizeSelectSelection,
  selectedValuesFromSelection,
  type SelectMode,
  type SelectSelection,
} from './selection-controller'
import type {
  SelectActiveChangeDetails,
  SelectOpenChangeDetails,
  SelectProps,
  SelectScopedProps,
  SelectValueForMode,
  SelectValueChangeDetails,
} from './select.types'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

export type SelectValue<
  Value extends string = string,
  Multiple extends boolean | undefined = false,
> = SelectValueForMode<Value, Multiple>

/* -------------------------------------------------------------------------------------------------
 * SelectValue
 * -----------------------------------------------------------------------------------------------*/

// A closed sheet and a lazily mounted list have no registered option
// hosts yet. Read declared labels without mounting the list or running
// application components. Mounted labels always take precedence.
const DeferredLabels = React.createContext<React.ReactNode>(null)
function declaredLabel(children: React.ReactNode, value: string): React.ReactNode {
  for (const child of React.Children.toArray(children)) {
    if (
      !React.isValidElement<{
        value?: string
        textValue?: string
        children?: React.ReactNode
      }>(child)
    )
      continue
    const { props } = child
    if (props.value === value) {
      const label = React.Children.toArray(props.children).find(
        (part) =>
          React.isValidElement(part) &&
          (part.type === SelectItemText ||
            (part.type as { staticConfig?: { displayName?: string } }).staticConfig
              ?.displayName === 'SelectItemText')
      )
      if (React.isValidElement<{ children?: React.ReactNode }>(label))
        return label.props.children
      if (props.textValue) return props.textValue
    }
    if (props.children) {
      const nested = declaredLabel(props.children, value)
      if (nested != null) return nested
    }
  }
}

const VALUE_NAME = 'SelectValue'

export const SelectValueFrame = styled(Text, {
  displayName: VALUE_NAME,
  minWidth: 0,
  flexShrink: 1,
  overflowWrap: 'anywhere',
})

export type SelectValueExtraProps = SelectScopedProps<{
  placeholder?: React.ReactNode
  separator?: string
}>

export type SelectValueProps = GetProps<typeof SelectValueFrame> & SelectValueExtraProps

export const SelectValue = createStyledHOC(
  SelectValueFrame,
  function SelectValue(propsIn: SelectValueExtraProps, forwardedRef) {
    const context = useSelectContext(propsIn.scope)
    const messages = useComponentMessages(selectMessages)
    const {
      scope,
      children: childrenProp,
      placeholder,
      separator = messages['select.valueSeparator'],
      ...props
    }: SelectValueProps = propsIn
    // We ignore `className` and `style` as this part shouldn't be styled.
    const itemParentContext = useSelectItemParentContext(scope)

    const composedRefs = useComposedRefs(forwardedRef, context.onValueNodeChange as any)

    // the label comes from the registry, which items fill in after mount and
    // outside any context value, so this is the one registry subscriber
    const [, rerender] = React.useReducer((version: number) => version + 1, 0)
    useIsomorphicLayoutEffect(
      () => itemParentContext.registry.subscribe(rerender),
      [itemParentContext.registry]
    )

    const declarations = React.useContext(DeferredLabels)
    const labelFor = (value: string) =>
      itemParentContext.registry.getItem(value)?.label ??
      (declarations && declaredLabel(declarations, value))

    // renderValue is synchronous for ssr and lazy item mounting
    let children = childrenProp
    if (children === undefined) {
      if (context.renderValue) {
        children = context.renderValue(context.value)
      } else if (context.mode === 'multiple') {
        children = context.selectedValues.map((value, index) => (
          <React.Fragment key={value}>
            {index ? separator : null}
            {labelFor(value) ?? value}
          </React.Fragment>
        ))
      } else {
        children = labelFor(context.selectedValues[0]) ?? context.value
      }
    }

    useRenderedSelectValue(
      !isWeb && context.lazyMount && context.renderValue && context.selectedValues.length
        ? children
        : null
    )
    return (
      <SelectValueFrame pointerEvents="none" ref={composedRefs} {...props}>
        {context.selectedValues.length ? children : (placeholder ?? children)}
      </SelectValueFrame>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * SelectIcon
 * -----------------------------------------------------------------------------------------------*/

export const SelectIcon = styled(View, {
  displayName: 'SelectIcon',
  'aria-hidden': true,
})

/* -------------------------------------------------------------------------------------------------
 * SelectItemIndicator
 * -----------------------------------------------------------------------------------------------*/

export const SelectItemIndicatorFrame = styled(View, {
  displayName: 'SelectItemIndicator',
})

export type SelectItemIndicatorProps = SelectScopedProps<
  GetProps<typeof SelectItemIndicatorFrame>
>

export const SelectItemIndicator = createStyledHOC(
  SelectItemIndicatorFrame,
  function SelectItemIndicator(
    props: {
      scope?: string
    },
    forwardedRef
  ) {
    const { scope, ...itemIndicatorProps } = props
    const context = useSelectItemParentContext(scope)
    const itemContext = useSelectItemContext(scope)

    if (context.shouldRenderWebNative) {
      return null
    }

    return itemContext.isSelected ? (
      <SelectItemIndicatorFrame aria-hidden {...itemIndicatorProps} ref={forwardedRef} />
    ) : null
  },
  // Web select/optgroup/option elements cannot contain Theme host spans.
  // The drawn frame receives the original theme prop directly.
  { disableTheme: isWeb }
)

/* -------------------------------------------------------------------------------------------------
 * SelectIndicator
 * -----------------------------------------------------------------------------------------------*/

export const SelectIndicatorFrame = styled(View, {
  displayName: 'SelectIndicator',
  position: 'absolute',
  top: 0,
  left: 0,
  pointerEvents: 'none',
  zIndex: 10,
})

export type SelectIndicatorProps = GetProps<typeof SelectIndicatorFrame>

export const SelectIndicator = createStyledHOC(
  SelectIndicatorFrame,
  function SelectIndicator(propsIn: SelectScopedProps<{}>, forwardedRef) {
    const { scope, ...props }: SelectScopedProps<SelectIndicatorProps> = propsIn
    const itemContext = useSelectItemParentContext(scope)
    const context = useSelectContext(scope)
    const [layout, setLayout] = React.useState<any>(null)

    const rafRef = React.useRef<any>(0)

    useIsomorphicLayoutEffect(() => {
      const update = (index: number | null) => {
        if (typeof index !== 'number') return
        renderer.cancelFrame(rafRef.current)
        rafRef.current = renderer.requestFrame(() => {
          const node = itemContext.listRef?.current?.[index]
          if (node) {
            setLayout(optionLayout(node))
          }
        })
      }

      // use ref for initial read to avoid depending on state
      if (context.open) update(context.activeIndexRef.current)

      return itemContext.activeIndexSubscribe(update)
    }, [context.open, itemContext.listRef])

    if (!layout) return null

    return <SelectIndicatorFrame ref={forwardedRef} {...props} {...layout} />
  }
)

/* -------------------------------------------------------------------------------------------------
 * SelectGroup
 * -----------------------------------------------------------------------------------------------*/

const GROUP_NAME = 'SelectGroup'

type SelectGroupContextValue = { id: string }

const { Provider: SelectGroupContextProvider, useStyledContext: useSelectGroupContext } =
  createStyledContext<SelectGroupContextValue>({ id: '' }, 'SelectGroup')

export const SelectGroupFrame = styled(View, {
  displayName: GROUP_NAME,
})

const NativeSelectFrame = styled(Text, {
  displayName: 'NativeSelect',
  render: 'select',
  maxWidth: '100%',
  whiteSpace: 'break-spaces',
  overflowWrap: 'anywhere',
})
const NativeSelect = NativeSelectFrame as any

// Only a browser Select needs these DOM hosts. Reuse the HTML reset and the
// option's text context without installing a component factory at app setup.
type SelectHosts = {
  option: React.FunctionComponent<{ value: string; children?: React.ReactNode }>
  optgroup: React.FunctionComponent<{ label: string; children?: React.ReactNode }>
}

let hosts: SelectHosts | undefined
function getSelectHosts() {
  if (!isWeb) return null
  return (hosts ??= {
    option: createComponent(
      htmlHostConfig(htmlTextStaticConfig, htmlTemplates.option.type)
    ),
    optgroup: createComponent(
      htmlHostConfig(htmlStaticConfig, htmlTemplates.optgroup.type)
    ),
  })
}

type SelectGroupProps = SelectScopedProps<GetProps<typeof SelectGroupFrame>>

const WebNativeGroup = React.createContext(false)

// A web-native Select owns one HTML field. Its options can be direct
// children, grouped, or wrapped in the usual Content and Viewport parts.
function NativeField({
  scope,
  children,
  controlled,
}: SelectScopedProps<{ children?: React.ReactNode; controlled: boolean }>) {
  const context = useSelectContext(scope)
  const itemParentContext = useSelectItemParentContext(scope)
  const selectHosts = getSelectHosts()
  const [trigger, setTrigger] = React.useState<NativeTriggerState | null>(null)
  // Preserve the control props on a single group used as the native field.
  const groups = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<SelectGroupProps> =>
      React.isValidElement<SelectGroupProps>(child) &&
      (child.type === SelectGroup ||
        (child.type as { staticConfig?: { displayName?: string } }).staticConfig
          ?.displayName === 'SelectGroup')
  )
  const {
    ref: forwardedRef,
    ...groupProps
  }: SelectGroupProps & {
    ref?: Parameters<typeof useNativeSelectLabel>[0]
  } = groups.length === 1 ? groups[0].props : {}
  delete groupProps.scope
  delete groupProps.children
  const StyledNativeSelect = React.useContext(SelectNativeComponentContext)
  const multiple = context.mode === 'multiple'
  const reflow = useConfiguration().largeText && !multiple
  const useSelectionName =
    !trigger &&
    !(
      groupProps['aria-label'] ||
      groupProps['aria-labelledby'] ||
      groupProps.accessibilityLabel ||
      groupProps.accessibilityLabelledBy
    )
  const nativeField = useNativeSelectLabel(
    forwardedRef,
    controlled,
    itemParentContext,
    useSelectionName
  )

  return (
    <NativeTriggerContext.Provider value={setTrigger}>
      <WebNativeGroup.Provider value={true}>
        <LabelFrame
          display={reflow ? 'inline-grid' : 'inline-flex'}
          {...(reflow && { maxWidth: '100%', gridTemplateColumns: 'minmax(0, 1fr)' })}
          className="t_press_target"
        >
          <NativeSelect
            {...(reflow && { gridColumn: '1', gridRow: '1', alignSelf: 'stretch' })}
            {...(StyledNativeSelect && {
              render: StyledNativeSelect,
              size: itemParentContext.size,
              style: { appearance: 'none' },
            })}
            {...nativeField}
            aria-label={trigger?.label ?? nativeField['aria-label']}
            aria-labelledby={trigger?.labelledBy}
            {...groupProps}
            disabled={trigger?.disabled || groupProps.disabled}
            value={context.value}
            multiple={multiple}
            name={itemParentContext.name}
            form={itemParentContext.form}
            id={itemParentContext.id}
            onChange={
              ((event: React.ChangeEvent<HTMLSelectElement>) => {
                const value = selectValue(event.currentTarget, multiple)
                itemParentContext.changeNativeValue(value, event.nativeEvent)
              }) as any
            }
          >
            {selectHosts && !multiple && !context.value && trigger?.placeholder && (
              <selectHosts.option value="">{trigger.placeholder}</selectHosts.option>
            )}
            {children}
          </NativeSelect>
          {reflow && <NativeSelectValue key={context.selectedValues[0]} />}
        </LabelFrame>
      </WebNativeGroup.Provider>
    </NativeTriggerContext.Provider>
  )
}

export const SelectGroup = createSelectGroup()
function createSelectGroup() {
  const SelectGroup = createStyledHOC(
    SelectGroupFrame,
    (propsIn: SelectScopedProps<{}>, forwardedRef) => {
      const props: SelectGroupProps = propsIn
      const { scope, ...groupProps } = props
      const groupId = React.useId()
      const selectHosts = getSelectHosts()
      const native = React.useContext(WebNativeGroup)
      const label =
        native &&
        React.Children.toArray(props.children).find(
          (part) => React.isValidElement(part) && part.type === SelectLabel
        )
      const groupLabel =
        native &&
        (props['aria-label'] ?? props.accessibilityLabel ?? getSelectLabelText(label))
      const content = native ? (
        groupLabel && selectHosts ? (
          <selectHosts.optgroup label={groupLabel}>{props.children}</selectHosts.optgroup>
        ) : (
          <>{props.children}</>
        )
      ) : (
        <SelectGroupFrame
          role="group"
          aria-labelledby={groupId}
          {...groupProps}
          ref={forwardedRef}
        />
      )

      return (
        <SelectGroupContextProvider scope={scope} id={groupId}>
          {content}
        </SelectGroupContextProvider>
      )
    },
    // Web select/optgroup/option elements cannot contain Theme host spans.
    // The drawn frame receives the original theme prop directly.
    { disableTheme: isWeb }
  )
  SelectGroup.displayName = GROUP_NAME
  return SelectGroup
}

/* -------------------------------------------------------------------------------------------------
 * SelectLabel
 * -----------------------------------------------------------------------------------------------*/

const LABEL_NAME = 'SelectLabel'

export const SelectLabelFrame = styled(Text, {
  displayName: LABEL_NAME,
})

export type SelectLabelProps = SelectScopedProps<GetProps<typeof SelectLabelFrame>>

export const SelectLabel = createStyledHOC(
  SelectLabelFrame,
  (propsIn: SelectScopedProps<{}>, forwardedRef) => {
    const props: SelectLabelProps = propsIn
    const { scope, ...labelProps } = props
    const context = useSelectItemParentContext(scope)
    const groupContext = useSelectGroupContext(scope)

    if (context.shouldRenderWebNative) {
      return null
    }

    return (
      <SelectLabelFrame
        render="div"
        id={groupContext.id}
        {...labelProps}
        ref={forwardedRef}
      />
    )
  },
  // Web select/optgroup/option elements cannot contain Theme host spans.
  // The drawn frame receives the original theme prop directly.
  { disableTheme: isWeb }
)

/* -------------------------------------------------------------------------------------------------
 * SelectSeparator
 * -----------------------------------------------------------------------------------------------*/

export const SelectSeparator = styled(View, {
  displayName: 'SelectSeparator',
})

/* -------------------------------------------------------------------------------------------------
 * Select
 * -----------------------------------------------------------------------------------------------*/

const selectAdaptState = { role: 'listbox' } as const

export function SelectRoot<
  Value extends string = string,
  Multiple extends boolean | undefined = false,
>(props: SelectScopedProps<SelectProps<Value, Multiple>>) {
  const adaptScope = `AdaptSelect${props.scope || ''}`
  const platform = shouldRenderNativePlatform(props.native)
  if (
    process.env.NODE_ENV !== 'production' &&
    !isWeb &&
    platform &&
    (props.open != null ||
      props.defaultOpen != null ||
      props.onOpenChange ||
      props.onActiveChange ||
      props.renderValue)
  ) {
    console.warn(
      'A native Select uses system menu visibility and item labels. Omit native for controlled opening, active-item events or renderValue. If the app requests native controls, set native={false}.'
    )
  }

  // open state lives here (above AdaptParent) so the Adapt handoff can drive
  // the adapted Sheet's open/close and unmount timing directly, mirroring Dialog
  const [open, requestOpenChange] = useControllableState<
    boolean,
    SelectOpenChangeDetails
  >({
    prop: props.open,
    defaultProp: props.defaultOpen || false,
    onChange: props.onOpenChange as any,
  })

  const handleAdaptOpenChange = React.useCallback(
    (nextOpen: boolean, details?: ThestralUIChangeEventDetails) => {
      switch (details?.reason) {
        case 'escape-key':
        case 'keyboard':
        case 'outside-press':
        case 'trigger-press':
        case 'item-press':
          requestOpenChange(nextOpen, details as SelectOpenChangeDetails)
          break
        default: {
          // Keep Select's closed reason union. A sheet snap or system dismissal
          // is the source event, so callers can inspect its exact cause.
          const change = createChangeEventDetails(
            nextOpen ? 'trigger-press' : 'outside-press',
            details,
            details?.trigger
          )
          requestOpenChange(nextOpen, change)
          if (change.isCanceled) details?.cancel()
        }
      }
    },
    [requestOpenChange]
  )

  return (
    <AdaptParent
      scope={adaptScope}
      // System pickers consume the option model directly. Their Adapt
      // subtree is never mounted and cannot register a sheet target.
      adaptChildren={!isWeb && platform ? undefined : props.children}
      open={open}
      state={
        isWeb
          ? { enableRemoveScroll: !props.disablePreventBodyScroll }
          : process.env.THESTRALUI_TARGET === 'native' && isIos
            ? selectAdaptState
            : undefined
      }
      onOpenChange={handleAdaptOpenChange}
    >
      <SelectInner
        {...(props as SelectScopedProps<SelectProps<string, boolean>>)}
        native={!!platform}
        adaptScope={adaptScope}
        open={open}
        requestOpenChange={requestOpenChange}
      />
    </AdaptParent>
  )
}

export const Select = withStaticProperties(SelectRoot, {
  Root: SelectRoot,
  Adapt: Adapt,
  Content: SelectContent,
  Group: SelectGroup,
  Icon: SelectIcon,
  Item: collectiblePart(SelectItem),
  ItemIndicator: SelectItemIndicator,
  ItemText: SelectItemText,
  Label: SelectLabel,
  ScrollDownButton: SelectScrollDownButton,
  ScrollUpButton: SelectScrollUpButton,
  Separator: SelectSeparator,
  Trigger: collectiblePart(SelectTrigger),
  Value: SelectValue,
  Viewport: SelectViewport,
  Indicator: SelectIndicator,
  FocusScope: FocusScopeController,
})

function createEmitter<Value>() {
  const listeners = new Set<(value: Value) => void>()
  const emit = (value: Value) => listeners.forEach((listener) => listener(value))
  const subscribe = (listener: (value: Value) => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  return { emit, subscribe }
}

function SelectInner(
  props: SelectScopedProps<SelectProps<string, boolean>> & {
    native: boolean
    adaptScope: string
    open: boolean
    requestOpenChange: ControllableStateSetter<boolean, SelectOpenChangeDetails>
  }
) {
  const {
    scope = '',
    adaptScope,
    native,
    children,
    open,
    requestOpenChange,
    value: valueProp,
    defaultValue,
    onValueChange,
    multiple = false,
    name,
    form,
    disablePreventBodyScroll,
    size: sizeProp = true,
    onActiveChange,
    dir,
    id,
    renderValue,
    lazyMount,
    zIndex,
  } = props

  const fieldId = React.useId()
  const isAdapted = useAdaptIsActive(adaptScope)
  const [sheetViewportId, setSheetViewportId] = React.useState<string>()
  const mode: SelectMode = multiple ? 'multiple' : 'single'

  const [valueState, requestValueChange] = useControllableState<
    SelectSelection,
    SelectValueChangeDetails
  >({
    prop: valueProp as SelectSelection | undefined,
    defaultProp: (defaultValue ?? (multiple ? [] : '')) as SelectSelection,
    onChange: onValueChange as any,
    transition: true,
  })

  const selectedValues = React.useMemo(
    () => selectedValuesFromSelection(normalizeSelectSelection(mode, valueState)),
    [mode, valueState]
  )
  const value = multiple ? selectedValues : (selectedValues[0] ?? '')

  const [registryVersion, rerenderRegistry] = React.useReducer(
    (version) => version + 1,
    0
  )
  const [registry] = React.useState(() => createSelectItemRegistry(rerenderRegistry))
  const pendingSelection = React.useRef(selectedValues)
  React.useInsertionEffect(() => {
    pendingSelection.current = selectedValues
  })

  // Accumulate multiple choices from the same event. A controlled owner can
  // decline every edit without rendering, so expire its uncommitted proposal.
  function requestSelection(
    next: SelectSelection,
    details: SelectValueChangeDetails,
    normalized = next
  ) {
    const previous = pendingSelection.current
    const proposed = selectedValuesFromSelection(normalized)
    pendingSelection.current = proposed
    if (multiple && valueProp !== undefined) {
      queueMicrotask(() => {
        if (pendingSelection.current === proposed)
          pendingSelection.current = selectedValues
      })
    }
    requestValueChange(next, details)
    if (details.isCanceled) pendingSelection.current = previous
  }

  // the active index is a ref plus an emitter, never React state: hover and
  // arrow keys must not re-render the list. an item that has to react (focus,
  // the roving tabindex) subscribes and updates only itself.
  // null until first open so floating-ui starts from selectedIndex
  const activeIndexRef = React.useRef<number | null>(null)
  const [activeChanges] = React.useState(createEmitter<number | null>)

  // a focus-driven scroll makes the browser re-dispatch mousemove under a
  // pointer that never moved; items compare against this to ignore it
  const lastPointerRef = React.useRef({ x: -1, y: -1 })
  const listContentRef = React.useRef<string[]>([])
  const listRef = React.useRef<Array<React.ComponentRef<'span'> | null>>([])
  const [valueNode, setValueNode] = React.useState<React.ComponentRef<'span'> | null>(
    null
  )
  const selectedIndex = Math.max(0, getSelectionAnchorIndex(registry, selectedValues))
  // Publish committed registry changes before child layout effects use the
  // navigation targets. The ref identities stay stable across registrations.
  React.useInsertionEffect(() => {
    listContentRef.current = registry.getTypeaheadLabels()
    listRef.current = registry.getNodes()
  }, [registry, registryVersion])

  const setActiveIndex = useEvent(
    (index: number | null, details?: SelectActiveChangeDetails) => {
      if (activeIndexRef.current === index) return
      activeIndexRef.current = index
      activeChanges.emit(index)
      if (typeof index === 'number') {
        const item = registry.getItems()[index]
        if (item && details) {
          if (!isWeb && details.reason === 'keyboard') listRef.current[index]?.focus?.()
          onActiveChange?.(item.value, details)
        }
      }
    }
  )

  const typeaheadRef = React.useRef({ text: '', timeout: null as any })
  const moveActive = useEvent((key: 1 | -1 | string, event?: unknown) => {
    const active = activeIndexRef.current
    let index: number
    if (typeof key === 'number') {
      index = registry.nextEnabledIndex(active, key)
    } else {
      const typeahead = typeaheadRef.current
      clearTimeout(typeahead.timeout)
      typeahead.text += key
      index = registry.findTypeaheadIndex(typeahead.text, active)
      if (index < 0 && typeahead.text.length > 1) {
        typeahead.text = key
        index = registry.findTypeaheadIndex(key, active)
      }
      typeahead.timeout = setTimeout(() => {
        typeahead.text = ''
      }, 750)
    }
    if (index >= 0) setActiveIndex(index, activeChangeDetails('keyboard', index, event))
  })

  React.useEffect(() => {
    const typeahead = typeaheadRef.current
    return () => clearTimeout(typeahead.timeout)
  }, [])

  const registeredItemCount = registry.getItems().length
  React.useEffect(() => {
    if (open) {
      // A selection or list update is not a new opening. A live keyboard
      // destination must stay active until the user moves it.
      const active = activeIndexRef.current
      if (isWeb && active != null) {
        const item = registry.getItems()[active]
        if (item && !item.disabled) return
      }
      const nextIndex = getInitialActiveIndex(registry, pendingSelection.current)
      if (nextIndex >= 0) {
        setActiveIndex(nextIndex, activeChangeDetails('list-navigation', nextIndex))
      }
    } else {
      setActiveIndex(null)
    }
  }, [registry, open, registeredItemCount, selectedIndex, setActiveIndex])

  const selectValue = useEvent(
    (nextItemValue: string, details: SelectValueChangeDetails) => {
      const item = registry.getItem(nextItemValue)
      if (!item || item.disabled) return
      requestSelection(
        toggleSelectedValue(mode, pendingSelection.current, nextItemValue),
        details
      )
      if (!multiple && !details.isCanceled) {
        requestOpenChange(
          false,
          createChangeEventDetails(
            details.reason === 'keyboard' ? 'keyboard' : 'item-press',
            details.event,
            details.trigger
          ) as SelectOpenChangeDetails
        )
      }
    }
  )

  const changeNativeValue = useEvent((nextValue: SelectSelection, event: unknown) => {
    const details = createChangeEventDetails(
      'native-change',
      event
    ) as SelectValueChangeDetails
    requestSelection(nextValue, details, normalizeSelectSelection(mode, nextValue))
  })

  if (process.env.THESTRALUI_TARGET !== 'web' && !isWeb && native) {
    return (
      <NativeSelectPicker
        id={id}
        size={sizeProp}
        dir={dir}
        selected={selectedValues}
        multiple={multiple}
        onChoose={(choice) =>
          changeNativeValue(
            toggleSelectedValue(mode, pendingSelection.current, choice),
            undefined
          )
        }
      >
        {children}
      </NativeSelectPicker>
    )
  }

  if (
    process.env.THESTRALUI_TARGET !== 'web' &&
    !guardDrawnControl('Select', 'same-style Select', native ? 'native' : 'same-style')
  )
    return null
  const content = (
    <SelectItemParentProvider
      scopeName={scope}
      scope={scope}
      adaptScope={adaptScope}
      mode={mode}
      selectedValues={selectedValues}
      registry={registry}
      size={sizeProp}
      activeIndexSubscribe={activeChanges.subscribe}
      activeIndexRef={activeIndexRef}
      requestOpenChange={requestOpenChange}
      id={id ?? (isWeb ? fieldId : undefined)}
      name={name}
      form={form}
      selectValue={selectValue}
      changeNativeValue={changeNativeValue}
      shouldRenderWebNative={native}
      setActiveIndex={setActiveIndex}
      selectedIndex={selectedIndex}
      lastPointerRef={lastPointerRef}
      listRef={listRef}
      moveActive={moveActive}
      search={moveActive}
    >
      <SelectProvider
        scope={scope}
        scopeName={scope}
        adaptScope={adaptScope}
        sheetViewportId={sheetViewportId}
        onSheetViewportIdChange={setSheetViewportId}
        disablePreventBodyScroll={disablePreventBodyScroll}
        dir={dir}
        blockSelection={false}
        fallback={false}
        valueNode={valueNode}
        onValueNodeChange={setValueNode}
        activeIndexRef={activeIndexRef}
        selectedIndex={selectedIndex}
        setActiveIndex={setActiveIndex}
        value={value}
        mode={mode}
        selectedValues={selectedValues}
        open={open}
        native={native}
        renderValue={renderValue}
        lazyMount={lazyMount}
      >
        {native ? (
          <NativeField scope={scope} controlled={valueProp !== undefined}>
            {children}
          </NativeField>
        ) : (
          <DeferredLabels.Provider
            value={isWeb && !renderValue && (isAdapted || lazyMount) ? children : null}
          >
            {isAdapted ? (
              children
            ) : (
              <SelectInlineImpl scope={scope} open={open} listContentRef={listContentRef}>
                {children}
              </SelectInlineImpl>
            )}
          </DeferredLabels.Provider>
        )}
      </SelectProvider>
      {(process.env.THESTRALUI_TARGET === 'web' || isWeb) && !native && name
        ? (mode === 'multiple' ? selectedValues : [value as string]).map((inputValue) => (
            <input
              key={inputValue}
              type="hidden"
              name={name}
              form={form}
              value={inputValue}
            />
          ))
        : null}
    </SelectItemParentProvider>
  )

  if (zIndex !== undefined) {
    return (
      <SelectZIndexContext.Provider value={zIndex}>
        {content}
      </SelectZIndexContext.Provider>
    )
  }

  return content
}
