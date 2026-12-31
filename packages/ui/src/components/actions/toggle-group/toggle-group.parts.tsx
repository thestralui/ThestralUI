import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { isWeb as runtimeIsWeb, isAndroid } from '../../../runtime/environment'
import { useRegisterFocusable } from '../../../runtime/overlay/registry'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { RovingFocusGroup } from '../../../behaviors/focus/RovingFocusGroup'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import type { GetProps, ThestralUIElement } from '../../../styling/types/types'
import type { NativeValue } from '@thestralui/core/controls/platform'
import type { RNViewProps } from '../../../styling/types/RNExclusiveTypes'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { useComposedRefs } from '../../../runtime/refs'
import { createStyledContext } from '../../../styling/createStyledContext'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/View'
import React from 'react'

import { NativeToggleGroup } from './native-toggle-group'
import type { ToggleActiveProps } from './toggle'
import { Toggle, ToggleFrame } from './toggle'
import { context as ToggleContext } from './toggle-group.context'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

const TOGGLE_GROUP_NAME = 'ToggleGroup'
const TOGGLE_GROUP_ITEM_NAME = 'ToggleGroupItem'
const TOGGLE_GROUP_CONTEXT = 'ToggleGroup'

/* -------------------------------------------------------------------------------------------------
 * ToggleGroupItem
 * -----------------------------------------------------------------------------------------------*/

const { Provider: ToggleGroupContext, useStyledContext: useToggleGroupContext } =
  createStyledContext<ToggleGroupContextValue>({}, TOGGLE_GROUP_CONTEXT)

type ToggleGroupItemExtraProps = ToggleActiveProps & {
  value: string
  id?: string
  disabled?: boolean
}

type ToggleGroupItemProps = GetProps<typeof ToggleFrame> & ToggleGroupItemExtraProps

const ToggleGroupItem = createToggleGroupItem()
function createToggleGroupItem() {
  const ToggleGroupItem = createStyledHOC(
    ToggleFrame,
    (propsIn: ScopedProps<ToggleGroupItemExtraProps>, forwardedRef) => {
      const props: ScopedProps<ToggleGroupItemProps> = propsIn
      const { __scopeToggleGroup, value, children, ...itemProps } = props
      const valueContext = useToggleGroupValueContext(__scopeToggleGroup)
      const context = useToggleGroupContext(__scopeToggleGroup)
      const toggleContext = ToggleContext.useStyledContext(__scopeToggleGroup)
      const active = valueContext.value.includes(value)
      const color = (props.color as typeof toggleContext.color) || toggleContext.color
      const disabled = !!(
        context.disabled ||
        props.disabled ||
        (isWeb && (props['aria-disabled'] === true || props.accessibilityState?.disabled))
      )

      // A nested Text has its own wrapping policy. Let a long word shrink
      // below its intrinsic width, while preserving explicit author choices.
      const content =
        isWeb && isThestralUIElement(children) && children.type.staticConfig.isText
          ? React.cloneElement(children, {
              minWidth: children.props.minWidth ?? 0,
              maxWidth: children.props.maxWidth ?? '100%',
              overflowWrap: children.props.overflowWrap ?? 'anywhere',
            })
          : children

      const inner = (
        <Toggle
          ref={forwardedRef}
          // on the roving path the group owns the tab order, so the item carries no
          // tabIndex of its own: Slot overlays child props over the roving Item's,
          // so a tabIndex here wins the merge and puts every toggle back in the tab
          // order. off that path nothing else makes the toggle focusable.
          {...(context.rovingFocus ? null : { tabIndex: disabled ? -1 : 0 })}
          {...(isWeb &&
            typeof children === 'string' && {
              overflowWrap: 'anywhere' as const,
            })}
          {...itemProps}
          {...(!isWeb && {
            'aria-selected': active,
            accessibilityState: { ...itemProps.accessibilityState, selected: active },
          })}
          active={active}
          disabled={disabled}
          onActiveChange={() => valueContext.toggle(value)}
        >
          {content}
        </Toggle>
      )

      return (
        <ToggleContext.Provider scope={__scopeToggleGroup} color={color} active={active}>
          {context.rovingFocus ? (
            <RovingFocusGroup.Item
              asChild="except-style"
              __scopeRovingFocusGroup={context.rovingScope || TOGGLE_GROUP_CONTEXT}
              tabIndex={disabled ? -1 : 0}
              active={active}
            >
              {inner}
            </RovingFocusGroup.Item>
          ) : (
            inner
          )}
        </ToggleContext.Provider>
      )
    }
  )
  ToggleGroupItem.displayName = TOGGLE_GROUP_ITEM_NAME
  return ToggleGroupItem
}

/* -------------------------------------------------------------------------------------------------
 * ToggleGroup
 * -----------------------------------------------------------------------------------------------*/

type ScopedProps<P> = P & { __scopeToggleGroup?: string }

interface ToggleGroupSingleProps extends ToggleGroupImplSingleProps {
  type: 'single'
}

interface ToggleGroupMultipleProps extends ToggleGroupImplMultipleProps {
  type: 'multiple'
}

interface ToggleGroupGeneralProps extends ToggleGroupImplProps {
  type: 'single' | 'multiple'
  value?: string | string[]
  defaultValue?: string | string[]
  onValueChange?(value: any): void
  disableDeactivation?: boolean
}

type ToggleGroupProps =
  | ToggleGroupSingleProps
  | ToggleGroupMultipleProps
  | ToggleGroupGeneralProps

const ToggleGroup = createToggleGroup()
function createToggleGroup() {
  const ToggleGroup = withStaticProperties(
    createRefComponent<ThestralUIElement, ScopedProps<ToggleGroupProps>>(
      (props, forwardedRef) => {
        const { type, ...toggleGroupProps } = props
        if (props['aria-disabled'] === true || props.accessibilityState?.disabled) {
          toggleGroupProps.disabled = true
        }

        const frame = React.useRef<ThestralUIElement>(null)
        const ref = useComposedRefs(forwardedRef, frame)
        if (!isWeb) {
          const registerFocusable = useRegisterFocusable()
          React.useEffect(() => {
            if (!props.id) return
            return registerFocusable(props.id, {
              focus: () => {
                if (!toggleGroupProps.disabled) frame.current?.focus?.()
              },
            })
          }, [registerFocusable, props.id, toggleGroupProps.disabled])
        }

        if (type === 'single') {
          const singleProps = toggleGroupProps as ToggleGroupImplSingleProps
          return <ToggleGroupImplSingle {...singleProps} ref={ref} />
        }

        if (type === 'multiple') {
          const { value, defaultValue, ...rest } =
            toggleGroupProps as ToggleGroupImplMultipleProps
          return (
            <ToggleGroupImplMultiple
              {...rest}
              value={typeof value === 'string' ? [value] : value}
              defaultValue={
                typeof defaultValue === 'string' ? [defaultValue] : defaultValue
              }
              ref={ref}
            />
          )
        }

        throw new Error(`Missing prop \`type\` expected on \`${TOGGLE_GROUP_NAME}\``)
      }
    ),
    {
      Item: ToggleGroupItem,
    }
  )
  ToggleGroup.displayName = TOGGLE_GROUP_NAME
  return ToggleGroup
}

/* -----------------------------------------------------------------------------------------------*/

type ToggleGroupValueContextValue = {
  type: 'single' | 'multiple'
  value: string[]
  toggle(value: string): void
}

const {
  Provider: ToggleGroupValueProvider,
  useStyledContext: useToggleGroupValueContext,
} = createStyledContext<ToggleGroupValueContextValue>(undefined, TOGGLE_GROUP_CONTEXT)

interface ToggleGroupImplSingleProps extends ToggleGroupImplProps {
  /** The controlled stateful value of the item that is pressed. */
  value?: string
  /** The value of the item that is pressed when initially rendered. */
  defaultValue?: string
  /** The callback that fires when the value of the toggle group changes. */
  onValueChange?(value: string): void
  /** Won't let the user turn the active item off. */
  disableDeactivation?: boolean
}

const ToggleGroupImplSingle = createRefComponent<
  ThestralUIElement,
  ScopedProps<ToggleGroupImplSingleProps>
>((props: ScopedProps<ToggleGroupImplSingleProps>, forwardedRef) => {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    disableDeactivation,
    native,
    ...toggleGroupSingleProps
  } = props

  const [value, setValue] = useControllableState<string | null>({
    notifyOnEdit: true,
    prop: valueProp,
    defaultProp: defaultValue ?? null,
    onChange: (next) => onValueChange?.(next ?? ''),
  })

  const toggle = React.useCallback(
    (item: string) =>
      setValue((previous) => (previous === item && !disableDeactivation ? null : item)),
    [setValue, disableDeactivation]
  )
  if (!isWeb && shouldRenderNativePlatform(native)) {
    return (
      <NativeToggleGroup
        group={toggleGroupSingleProps}
        ref={forwardedRef}
        type="single"
        disableDeactivation={disableDeactivation}
        value={value ?? ''}
        onChange={setValue}
      />
    )
  }
  return (
    <ToggleGroupValueProvider
      scope={props.__scopeToggleGroup}
      type="single"
      value={value !== null ? [value] : []}
      toggle={toggle}
    >
      <ToggleGroupImpl {...toggleGroupSingleProps} ref={forwardedRef} />
    </ToggleGroupValueProvider>
  )
})

interface ToggleGroupImplMultipleProps extends ToggleGroupImplProps {
  /** The controlled stateful value of the items that are pressed. */
  value?: string[]
  /** The value of the items that are pressed when initially rendered. */
  defaultValue?: string[]
  /** The callback that fires when the state of the toggle group changes. */
  onValueChange?(value: string[]): void
  disableDeactivation?: boolean
}

const ToggleGroupImplMultiple = createRefComponent<
  ThestralUIElement,
  ToggleGroupImplMultipleProps
>((props: ScopedProps<ToggleGroupImplMultipleProps>, forwardedRef) => {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    native,
    ...toggleGroupMultipleProps
  } = props
  delete toggleGroupMultipleProps.disableDeactivation

  const [value = [], setValue] = useControllableState({
    notifyOnEdit: true,
    prop: valueProp,
    defaultProp: defaultValue!,
    onChange: onValueChange,
  })

  const pending = React.useRef<string[] | undefined>(undefined)
  React.useLayoutEffect(() => {
    pending.current = undefined
  })
  const toggle = React.useCallback(
    (item: string) => {
      const edit = (previous: string[] = []) =>
        previous.includes(item)
          ? previous.filter((value) => value !== item)
          : [...previous, item]
      if (valueProp === undefined) return setValue(edit)
      // Combine edits from the same event. Once the owner has had a chance
      // to commit, its selection wins even if it rejected every edit.
      const next = edit(pending.current ?? valueProp)
      pending.current = next
      queueMicrotask(() => {
        if (pending.current === next) pending.current = undefined
      })
      setValue(next)
    },
    [setValue, valueProp]
  )

  if (!isWeb && shouldRenderNativePlatform(native)) {
    return (
      <NativeToggleGroup
        group={toggleGroupMultipleProps}
        ref={forwardedRef}
        type="multiple"
        value={value}
        onChange={setValue}
        onToggle={toggle}
      />
    )
  }
  return (
    <ToggleGroupValueProvider
      scope={props.__scopeToggleGroup}
      type="multiple"
      value={value}
      toggle={toggle}
    >
      <ToggleGroupImpl {...toggleGroupMultipleProps} ref={forwardedRef} />
    </ToggleGroupValueProvider>
  )
})

/* -----------------------------------------------------------------------------------------------*/

type ToggleGroupContextValue = {
  rovingScope?: string
  rovingFocus?: boolean
  disabled?: boolean
}

type RovingFocusGroupProps = React.ComponentPropsWithoutRef<typeof RovingFocusGroup>

const ToggleGroupFrame = styled(View, {
  displayName: TOGGLE_GROUP_NAME,
  variants: {
    orientation: styled.dynamic<'horizontal' | 'vertical'>((orientation, { largeText }) =>
      largeText && orientation === 'horizontal' ? { flexWrap: 'wrap' } : undefined
    ),
  },
})

type ToggleGroupImplExtraProps = {
  native?: NativeValue
  onLayout?: RNViewProps['onLayout']
  orientation?: 'horizontal' | 'vertical'
  rovingFocus?: boolean
  dir?: RovingFocusGroupProps['dir']
  loop?: RovingFocusGroupProps['loop']
  color?: string
}

type ToggleGroupImplProps = Omit<GetProps<typeof ToggleGroupFrame>, 'orientation'> &
  ToggleGroupImplExtraProps

const ToggleGroupImpl = createStyledHOC(
  ToggleGroupFrame,
  (propsIn: ScopedProps<ToggleGroupImplExtraProps>, forwardedRef) => {
    const props: ScopedProps<ToggleGroupImplProps> = propsIn
    const {
      __scopeToggleGroup,
      disabled = false,
      orientation = 'horizontal',
      dir,
      rovingFocus = true,
      loop = true,
      color,
      ...toggleGroupProps
    } = props
    const direction = useDirection(dir)
    const [measuredWidth, setMeasuredWidth] = React.useState<number>()
    const width =
      typeof toggleGroupProps.width === 'number' ? toggleGroupProps.width : measuredWidth
    const count = React.Children.toArray(toggleGroupProps.children).length
    const gap = typeof toggleGroupProps.gap === 'number' ? toggleGroupProps.gap : 0
    const minimum = isWeb ? 24 : isAndroid ? 48 : 44
    const constrained =
      orientation === 'horizontal' &&
      width != null &&
      width < count * minimum + Math.max(0, count - 1) * gap

    const content = (
      <ToggleGroupFrame
        role="group"
        {...(!isWeb && { focusable: !!toggleGroupProps.id && !disabled })}
        {...(dir && (isWeb ? { dir } : { direction: dir }))}
        ref={forwardedRef}
        data-disabled={disabled ? '' : undefined}
        orientation={orientation}
        {...(constrained && { flexWrap: 'wrap' })}
        {...toggleGroupProps}
        {...{
          onLayout: (event: Parameters<NonNullable<RNViewProps['onLayout']>>[0]) => {
            toggleGroupProps.onLayout?.(event)
            const width = event.nativeEvent.layout.width
            if (width > 0) setMeasuredWidth(width)
          },
        }}
        disabled={disabled}
        aria-disabled={disabled || undefined}
      />
    )

    return (
      <ToggleGroupContext
        scope={__scopeToggleGroup}
        rovingScope={__scopeToggleGroup}
        rovingFocus={rovingFocus}
        disabled={disabled}
      >
        <ToggleContext.Provider scope={__scopeToggleGroup} color={color}>
          {rovingFocus ? (
            <RovingFocusGroup
              asChild="except-style"
              __scopeRovingFocusGroup={__scopeToggleGroup || TOGGLE_GROUP_CONTEXT}
              orientation={orientation}
              dir={direction}
              loop={loop}
            >
              {content}
            </RovingFocusGroup>
          ) : (
            content
          )}
        </ToggleContext.Provider>
      </ToggleGroupContext>
    )
  }
)

export { ToggleGroup }
export type {
  ToggleGroupItemProps,
  ToggleGroupMultipleProps,
  ToggleGroupProps,
  ToggleGroupSingleProps,
}
