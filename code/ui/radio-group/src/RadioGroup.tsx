import type { GetProps, StylePiece, WithDeclaredVariants } from '@thestralui/core'
import { DirectionProvider } from '@thestralui/use-direction'
import {
  createStyledHOC,
  guardDrawnControl,
  isWeb as runtimeIsWeb,
  shouldRenderNativePlatform,
  styled,
  Slot,
  useConfiguration,
  useComposedRefs,
  View,
  withStaticProperties,
} from '@thestralui/core'
import type {
  RadioGroupContextValue,
  RadioGroupItemContextValue,
} from '@thestralui/radio-headless'
import {
  useRadioGroup,
  useRadioGroupItem,
  useRadioGroupItemIndicator,
} from '@thestralui/radio-headless'
import { RovingFocusGroup, type RovingFocusGroupProps } from '@thestralui/roving-focus'
import React from 'react'
import { renderPlatformRadio, renderPlatformRadioList } from './platformRadio'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

const mobileMark = { side: 28, lineWidth: 1, corner: 100 } as const

const RADIO_GROUP_ITEM_NAME = 'RadioGroupItem'

export const RadioGroupItemFrame = styled(View, {
  displayName: RADIO_GROUP_ITEM_NAME,
  render: 'button',
  alignItems: 'center',
  justifyContent: 'center',

  variants: {
    disabled: {
      true: {
        pointerEvents: 'none',
        userSelect: 'none',
      },
    },
  } as const,
})

const RADIO_GROUP_INDICATOR_NAME = 'RadioGroupIndicator'

export const RadioGroupIndicatorFrame = styled(View, {
  displayName: RADIO_GROUP_INDICATOR_NAME,
})

const RADIO_GROUP_NAME = 'RadioGroup'

const RadioGroupFrameBase = styled(View, {
  displayName: RADIO_GROUP_NAME,

  variants: {
    orientation: {
      horizontal: {
        flexDirection: 'row',
      },
      vertical: {
        flexDirection: 'column',
      },
    },
  } as const,
})

export const RadioGroupFrame: WithDeclaredVariants<
  typeof RadioGroupFrameBase,
  'orientation'
> = RadioGroupFrameBase

type RadioGroupIndicatorExtraProps = {
  forceMount?: boolean
}

export type RadioGroupIndicatorProps = GetProps<typeof RadioGroupIndicatorFrame> &
  RadioGroupIndicatorExtraProps

export const RadioGroupContext = React.createContext<RadioGroupContextValue>({})
export const RadioGroupItemContext = React.createContext<RadioGroupItemContextValue>({
  checked: false,
  disabled: false,
})

type RadioGroupItemExtraProps = {
  value: string
  id?: string
  labelledBy?: string
  disabled?: boolean
  activeStyle?: StylePiece
  activeTheme?: string | null
}

export type RadioGroupItemProps = GetProps<typeof RadioGroupItemFrame> &
  RadioGroupItemExtraProps

type RadioGroupExtraProps = {
  dir?: RovingFocusGroupProps['dir']
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  required?: boolean
  disabled?: boolean
  name?: string
  native?: import('@thestralui/core').NativeValue
  accentColor?: string
}

export type RadioGroupProps = GetProps<typeof RadioGroupFrame> & RadioGroupExtraProps

// Let the style runtime choose the active orientation before deciding
// how the host lays out its items or which arrow keys move between them.
// This frame resolves just the variant and adds no view to the tree.
const RadioAxis = styled(RadioGroupFrame, {}, { acceptsClassName: false })

function ResolvedRadioAxis({
  style,
  children,
  ...events
}: {
  style?: { flexDirection?: string }
  children?: React.ReactNode
}) {
  const direction = style?.flexDirection
  return (
    <Slot {...events}>
      {React.isValidElement<RadioGroupProps>(children) &&
        React.cloneElement(children, {
          orientation: direction === 'row' ? 'horizontal' : 'vertical',
        })}
    </Slot>
  )
}

// Separate platform cells still form one logical group. Use the item values
// so a React reorder updates positions without replacing the focused cell.
const RadioPositions = React.createContext<{
  id: string
  accentColor?: string
  onKeyDown?: RadioGroupProps['onKeyDown']
  items: Map<string, number>
} | null>(null)

function radioPositions(children: React.ReactNode, items = new Map<string, number>()) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode; value?: string }>(child))
      return
    const name = (child.type as { displayName?: string }).displayName
    if (name === RADIO_GROUP_NAME) return
    if (name === RADIO_GROUP_ITEM_NAME && child.props.value != null) {
      items.set(child.props.value, items.size)
    } else if (child.props.children != null) radioPositions(child.props.children, items)
  })
  return items
}

const RadioGroupComponent = createStyledHOC(
  RadioGroupFrame,
  (propsIn: RadioGroupExtraProps, ref) => {
    const props: RadioGroupProps = propsIn
    const { orientation, ...rest } = props
    return (
      <RadioAxis orientation={orientation} render={<ResolvedRadioAxis />}>
        <RadioGroupInner {...rest} ref={ref} />
      </RadioAxis>
    )
  }
)

const RadioGroupInner = createStyledHOC(
  RadioGroupFrame,
  (propsIn: RadioGroupExtraProps, ref) => {
    const props: RadioGroupProps = propsIn
    const {
      value,
      defaultValue,
      onValueChange,
      required = false,
      disabled: ownDisabled = false,
      name,
      native,
      accentColor,
      orientation = 'vertical',
      ...rest
    } = props

    const host = React.useRef<React.ComponentRef<typeof RadioGroupFrame>>(null)
    const groupRef = useComposedRefs(ref, host)
    const [fieldsetDisabled, setFieldsetDisabled] = React.useState(false)
    React.useLayoutEffect(() => {
      const frame = host.current
      if (!isWeb || !(frame instanceof HTMLElement)) return
      const fieldsets: HTMLFieldSetElement[] = []
      let ancestor = frame.closest('fieldset')
      while (ancestor) {
        fieldsets.push(ancestor)
        ancestor = ancestor.parentElement?.closest('fieldset') ?? null
      }
      const sync = () =>
        setFieldsetDisabled(
          fieldsets.some(
            (fieldset) =>
              fieldset.disabled &&
              !fieldset.querySelector(':scope > legend')?.contains(frame)
          )
        )
      sync()
      const observer = new MutationObserver(sync)
      for (const fieldset of fieldsets)
        observer.observe(fieldset, { attributes: true, attributeFilter: ['disabled'] })
      return () => observer.disconnect()
    }, [])
    const disabled =
      useConfiguration().fieldsetDisabled || ownDisabled || fieldsetDisabled
    const { providerValue, frameAttrs, rovingFocusGroupAttrs } = useRadioGroup({
      orientation: orientation === 'horizontal' ? 'horizontal' : 'vertical',
      name,
      defaultValue,
      value,
      onValueChange,
      required,
      disabled,
      native: !!shouldRenderNativePlatform(native),
      accentColor,
    })

    const list = providerValue.native
      ? renderPlatformRadioList(props, providerValue)
      : null
    const groupID = React.useId()
    const positions =
      !isWeb && providerValue.native && !list
        ? {
            id: rest.id ?? rest.nativeID ?? groupID,
            accentColor,
            onKeyDown: rest.onKeyDown,
            items: radioPositions(rest.children),
          }
        : null
    const frame = (
      <RadioGroupFrame
        orientation={orientation}
        {...frameAttrs}
        {...(positions && { nativeID: positions.id, collapsable: false })}
        ref={isWeb ? groupRef : ref}
        {...(isWeb ? { tabIndex: -1 } : { focusable: !disabled })}
        {...rest}
        {...(isWeb && {
          onFocus: (event) => {
            rest.onFocus?.(event)
            if (
              disabled ||
              event.defaultPrevented ||
              event.target !== event.currentTarget
            )
              return
            const frame = event.currentTarget
            if (!(frame instanceof HTMLElement)) return
            const choices = frame.querySelectorAll<HTMLElement>(
              '[role="radio"]:not([aria-disabled="true"]):not(:disabled),input[type="radio"]:not(:disabled)'
            )
            const selected = Array.from(choices).find(
              (item) =>
                item.getAttribute('aria-checked') === 'true' || item.matches(':checked')
            )
            ;(selected ?? choices[0])?.focus()
          },
        })}
      >
        {positions ? (
          <RadioPositions.Provider value={positions}>
            {rest.children}
          </RadioPositions.Provider>
        ) : (
          (list ?? rest.children)
        )}
      </RadioGroupFrame>
    )
    // Only the web keyboard handler needs a wrapper. A bare View here would
    // shrink to zero around percentage-width groups in centered containers.
    return (
      <RadioGroupContext.Provider value={providerValue}>
        {isWeb ? (
          <RovingFocusGroup
            {...rovingFocusGroupAttrs}
            currentTabStopId={providerValue.value ?? null}
            dir={props.dir}
          >
            {frame}
          </RovingFocusGroup>
        ) : props.dir ? (
          <DirectionProvider dir={props.dir}>{frame}</DirectionProvider>
        ) : (
          frame
        )}
      </RadioGroupContext.Provider>
    )
  }
)

const RadioGroupItem = createStyledHOC(
  RadioGroupItemFrame,
  (propsIn: RadioGroupItemExtraProps, ref) => {
    const props: RadioGroupItemProps & { _nativeLayout?: RadioGroupItemProps } = propsIn
    const {
      _nativeLayout,
      value,
      labelledBy,
      onPress,
      onKeyDown,
      onFocus,
      disabled,
      id,
      activeStyle,
      activeTheme,
      ...rest
    } = props

    const item = useRadioGroupItem({
      radioGroupContext: RadioGroupContext,
      ref,
      value,
      id,
      labelledBy: rest['aria-labelledby'] ?? labelledBy,
      'aria-label': rest['aria-label'] ?? rest.accessibilityLabel,
      disabled,
      onPress: onPress!,
      onKeyDown,
      // compose, not spread: a focus handler left in `rest` would replace the item's
      // arrow-key selection handler
      onFocus,
    })

    const {
      providerValue,
      checked,
      bubbleInput,
      rovingFocusGroupAttrs,
      frameAttrs,
      isFormControl,
      native,
    } = item

    const positions = React.useContext(RadioPositions)
    if (native) {
      const control = renderPlatformRadio(
        _nativeLayout ?? props,
        item,
        RADIO_GROUP_INDICATOR_NAME
      )
      if (control) {
        const index = positions?.items.get(value)
        if (!positions) return control
        // A child component can render an item absent from the static list.
        // It still belongs to this group and inherits the same mark color.
        return React.cloneElement(control, {
          ...(!isWeb && {
            accentColor: positions.accentColor,
            onGroupKeyDown: positions.onKeyDown,
          }),
          ...(index != null && {
            radioGroupID: positions.id,
            radioIndex: index,
            radioCount: positions.items.size,
          }),
        })
      }
    }
    const mobile = !isWeb && native
    if (!isWeb && !guardDrawnControl('RadioGroup', 'same-style RadioGroup', 'same-style'))
      return null
    return (
      <RadioGroupItemContext.Provider value={providerValue}>
        <RovingFocusGroup.Item
          {...rovingFocusGroupAttrs}
          {...(isWeb && { tabStopId: value })}
        >
          <RadioGroupItemFrame
            theme={checked ? (activeTheme ?? null) : null}
            {...(mobile && {
              width: mobileMark.side,
              height: mobileMark.side,
              borderWidth: mobileMark.lineWidth,
              borderRadius: mobileMark.corner,
              borderColor: 'color',
            })}
            {...frameAttrs}
            {...rest}
            style={[rest.style, checked && activeStyle]}
          >
            {mobile && !rest.children && checked ? (
              <View
                pointerEvents="none"
                width="50%"
                height="50%"
                borderRadius={mobileMark.corner}
                backgroundColor="color"
              />
            ) : (
              rest.children
            )}
          </RadioGroupItemFrame>
        </RovingFocusGroup.Item>
        {isFormControl && bubbleInput}
      </RadioGroupItemContext.Provider>
    )
  }
)

RadioGroupItem.displayName = 'RadioGroupItem'

const RadioGroupIndicator = createStyledHOC(
  RadioGroupIndicatorFrame,
  (propsIn: RadioGroupIndicatorExtraProps, forwardedRef) => {
    const props: RadioGroupIndicatorProps = propsIn
    const { forceMount, disabled, ...indicatorProps } = props
    const { checked, ...useIndicatorRest } = useRadioGroupItemIndicator({
      radioGroupItemContext: RadioGroupItemContext,
      disabled,
    })

    if (forceMount || checked) {
      return (
        <RadioGroupIndicatorFrame
          {...useIndicatorRest}
          ref={forwardedRef}
          {...indicatorProps}
        />
      )
    }

    return null
  }
)

RadioGroupIndicator.displayName = 'RadioGroupIndicator'

export const RadioGroup = withStaticProperties(RadioGroupComponent, {
  Item: RadioGroupItem,
  Indicator: RadioGroupIndicator,
})

RadioGroup.displayName = 'RadioGroup'
