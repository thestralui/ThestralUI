import { setIndeterminate } from '../../../runtime/ports/checkbox'
// fork of radix
// https://github.com/radix-ui/primitives/tree/main/packages/react/checkbox/src/Checkbox.tsx

import type {
  CheckedState,
  CheckboxExtraProps as HeadlessCheckboxExtraProps,
} from './checkbox.headless'
import { isIndeterminate, useCheckbox } from './checkbox.headless'
import type { GetProps, StylePiece } from '../../../styling/types/types'
import type { NativeValue } from '@thestralui/core/controls/platform'
import { ControlInput } from '../../../styling/controlInput'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import {
  guardDrawnControl,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { isWeb } from '../../../runtime/environment'
import { useComposedRefs } from '../../../runtime/refs'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { checkboxMessages } from '../../../behaviors/messages/en'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { useRegisterFocusable } from '../../../runtime/overlay/registry'
import { LabelFrame } from '../../typography/label'
import { useDirection } from '../../../hooks/use-direction'
import { useControllableState } from '../../../hooks/use-controllable-state'
import React, { useMemo } from 'react'

import { CheckboxStyledContext } from './checkbox-styled-context'

const mobileMark = { side: 28, lineWidth: 1, corner: 6 } as const

const INDICATOR_NAME = 'CheckboxIndicator'

export const CheckboxIndicatorFrame = styled(View, {
  // use Checkbox for easier themes
  displayName: INDICATOR_NAME,
  context: CheckboxStyledContext,
})

const CHECKBOX_NAME = 'Checkbox'

export const CheckboxFrame = styled(View, {
  displayName: CHECKBOX_NAME,
  render: 'button',
  context: CheckboxStyledContext,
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

type CheckboxExtraProps = HeadlessCheckboxExtraProps & {
  native?: NativeValue
}

type CheckboxFrameActiveStyleProps = {
  activeStyle?: StylePiece
  activeTheme?: string | null
}

type CheckboxIndicatorActiveStyleProps = {
  activeStyle?: StylePiece
}

export type CheckboxProps = GetProps<typeof CheckboxFrame> &
  CheckboxExtraProps &
  CheckboxFrameActiveStyleProps

type CheckboxIndicatorExtraProps = {
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
}

export type CheckboxIndicatorProps = GetProps<typeof CheckboxIndicatorFrame> &
  CheckboxIndicatorExtraProps &
  CheckboxIndicatorActiveStyleProps

export const CheckboxContext = React.createContext<{
  checked: CheckedState
  disabled?: boolean
}>({
  checked: false,
  disabled: false,
})

const outerProperty =
  /^(margin.*|alignSelf|justifySelf|placeSelf|position|inset.*|top|left|bottom|right|start|end|zIndex|order|flex|flexBasis|flexShrink|flexGrow|gridArea|gridColumn.*|gridRow.*)$/

function takeLayout(properties: Record<string, unknown>) {
  const layout: Record<string, unknown> = {}
  for (const key of Object.keys(properties)) {
    if (outerProperty.test(key)) {
      layout[key] = properties[key]
      delete properties[key]
    }
  }
  return layout
}

// styled(Checkbox) passes compiled classes and their slot entries instead
// of the original style props. Keep both representations on the same host.
function splitWebLayout(input: Record<string, unknown>) {
  const layout = takeLayout(input)
  if (input.style && typeof input.style === 'object' && !Array.isArray(input.style)) {
    const style = { ...input.style }
    layout.style = takeLayout(style)
    input.style = style
  }
  const marker = 'data-thestralui-hoc-class'
  const binding = input[marker] as
    | [Record<string, string>, Map<string, unknown> | undefined]
    | undefined
  if (binding) {
    const classes = { ...binding[0] }
    const outer = takeLayout(classes)
    const slots = new Map(binding[1])
    const outerSlots = new Map<string, unknown>()
    for (const [key, entries] of slots) {
      if (outerProperty.test(key)) {
        outerSlots.set(key, entries)
        slots.delete(key)
      }
    }
    input[marker] = [classes, slots]
    layout[marker] = [outer, outerSlots]
  }
  return layout
}

const CheckboxComponent = createStyledHOC(
  CheckboxFrame,
  function Checkbox(
    extraProps: CheckboxExtraProps & CheckboxFrameActiveStyleProps,
    forwardedRef
  ) {
    const propsIn: CheckboxProps & { _nativeLayout?: CheckboxProps } = extraProps
    const {
      _nativeLayout,
      checked: checkedProp,
      children,
      defaultChecked,
      onCheckedChange,
      native,
      activeStyle,
      activeTheme,
      ...props
    } = propsIn
    if (useConfiguration().fieldsetDisabled) props.disabled = true

    const [checked = false, setChecked] = useControllableState({
      notifyOnEdit: true,
      prop: checkedProp,
      defaultProp: defaultChecked!,
      onChange: onCheckedChange,
    })

    const target = React.useRef<React.ComponentRef<typeof CheckboxFrame>>(null)
    const { checkboxProps, checkboxRef, bubbleInput } = useCheckbox(
      isWeb ? { ...props, checked: checkedProp, defaultChecked } : props,
      [checked, setChecked],
      useComposedRefs(forwardedRef, target)
    )
    if (isWeb) {
      delete (checkboxProps as CheckboxProps).checked
      delete (checkboxProps as CheckboxProps).defaultChecked
    }
    const messages = useComponentMessages(checkboxMessages)
    const platform = shouldRenderNativePlatform(native)
    const mobile = platform === 'ios' || platform === 'android'

    const registerFocusable = useRegisterFocusable()
    React.useEffect(() => {
      if (process.env.THESTRALUI_TARGET !== 'native' || !props.id) return

      const control = {
        disabled: props.disabled,
        activate: () => {
          setChecked((current) => current !== true)
        },
        focus: () => target.current?.focus?.(),
      }
      return registerFocusable(props.id, control)
    }, [registerFocusable, props.id, props.disabled, setChecked])

    const memoizedContext = useMemo(
      () => ({
        checked,
        disabled: checkboxProps.disabled,
      }),
      [checked, checkboxProps.disabled]
    )

    const { Indicator } = CheckboxStyledContext.useStyledContext()
    const direction = useDirection(
      props.direction === 'rtl' ? 'rtl' : props.direction === 'ltr' ? 'ltr' : undefined,
      null
    )
    const generatedId = React.useId()
    const custom =
      mobile &&
      (props.asChild ||
        props.onLongPress ||
        activeStyle ||
        (activeTheme && activeTheme !== 'brand') ||
        (children != null &&
          (!isThestralUIElement(children) ||
            children.type.staticConfig.displayName !== INDICATOR_NAME ||
            children.props.children != null ||
            children.props.forceMount ||
            children.props.activeStyle ||
            children.props.style)))
    if (process.env.NODE_ENV !== 'production' && custom) {
      console.warn(
        '[ThestralUI] Checkbox native cannot render a custom indicator, active style, long-press handler or asChild. Using the drawn checkbox.'
      )
    }
    if (mobile && !custom) {
      const state = isIndeterminate(checked)
        ? 'checkbox.mixed'
        : checked
          ? 'checkbox.checked'
          : 'checkbox.unchecked'
      // UIKit voices the localized checkbox value on its button. Preserve
      // unrelated host state without repeating the same choice on its parent.
      const accessibilityState = props.accessibilityState && {
        ...props.accessibilityState,
      }
      if (platform === 'ios' && accessibilityState) {
        delete accessibilityState.checked
        delete accessibilityState.selected
      }
      return (
        <ControlInput
          component="Checkbox"
          direction={direction}
          ref={checkboxRef}
          testID={props.testID}
          onLayout={props.onLayout}
          hostProps={Object.fromEntries(
            Object.entries({
              ...props,
              accessibilityState,
              'aria-required': props.required,
            }).filter(([key]) =>
              /^(onFocus|onBlur|accessibilityHint|accessibilityState|accessibilityLanguage|accessibilityLabelledBy|aria-required|aria-labelledby|aria-describedby|focusable)$/.test(
                key
              )
            )
          )}
          labelledBy={checkboxProps['aria-labelledby']}
          layoutProps={_nativeLayout ?? props}
          style={(_nativeLayout ?? props).style}
          label={props['aria-label'] ?? checkboxProps.accessibilityLabel}
          accessibilityValue={
            platform === 'ios'
              ? (props['aria-valuetext'] ??
                props.accessibilityValue?.text ??
                messages[state])
              : undefined
          }
          disabled={props.disabled}
          value={isIndeterminate(checked) ? 'mixed' : checked === true}
          onPress={props.onPress}
          onChange={(next) => setChecked(next === true || next === 'true')}
        />
      )
    }
    if (platform === 'web') {
      const { labelledBy, 'aria-labelledby': ariaLabelledBy, ...inputProps } = props
      // The label is the flex/grid item. Leave the glyph dimensions and
      // form events on the input, and position the outer box only once.
      const layout = splitWebLayout(inputProps)
      return (
        <LabelFrame
          htmlFor={props.id ?? generatedId}
          display="inline-flex"
          className="t_press_target"
          {...layout}
        >
          <View
            {...inputProps}
            id={props.id ?? generatedId}
            ref={(node) => {
              checkboxRef(node)
              if (isWeb) setIndeterminate(node, isIndeterminate(checked))
            }}
            render={
              <input
                type="checkbox"
                style={{ appearance: 'auto' }}
                aria-labelledby={
                  labelledBy ?? ariaLabelledBy ?? checkboxProps['aria-labelledby']
                }
                checked={checked === true}
                onChange={(event) => {
                  setChecked(event.currentTarget.checked)
                  if (isIndeterminate(checkedProp))
                    setIndeterminate(event.currentTarget, true)
                }}
              />
            }
          />
        </LabelFrame>
      )
    }

    if (!guardDrawnControl('Checkbox', 'same-style Checkbox', 'same-style')) return null
    const isActive = !!checked
    const disabled = platform ? props.disabled : checkboxProps.disabled

    return (
      <CheckboxContext.Provider value={memoizedContext}>
        <CheckboxFrame
          render="button"
          ref={checkboxRef}
          {...(platform && {
            width: mobileMark.side,
            height: mobileMark.side,
            borderWidth: mobileMark.lineWidth,
            borderRadius: mobileMark.corner,
            borderColor: 'color',
          })}
          theme={isActive ? (activeTheme ?? null) : null}
          {...(isWeb && { type: 'button' })}
          checked={checked}
          {...(checkboxProps as CheckboxProps)}
          style={[checkboxProps.style, isActive && activeStyle]}
          active={isActive}
          disabled={disabled}
        >
          {mobile && !children && isActive && Indicator ? (
            <Indicator name={isIndeterminate(checked) ? 'minus' : 'check'} />
          ) : (
            children
          )}
        </CheckboxFrame>
        {bubbleInput}
      </CheckboxContext.Provider>
    )
  }
)

const CheckboxIndicator = createStyledHOC(
  CheckboxIndicatorFrame,
  (
    propsIn: CheckboxIndicatorExtraProps & CheckboxIndicatorActiveStyleProps,
    forwardedRef
  ) => {
    const props: CheckboxIndicatorProps = propsIn
    const { children, forceMount, activeStyle, ...indicatorProps } = props
    const { active } = CheckboxStyledContext.useStyledContext()
    const context = React.useContext(CheckboxContext)

    if (forceMount || isIndeterminate(context.checked) || context.checked === true) {
      return (
        <CheckboxIndicatorFrame
          pointerEvents="none"
          {...indicatorProps}
          style={[indicatorProps.style, active && activeStyle]}
          ref={forwardedRef}
        >
          {children}
        </CheckboxIndicatorFrame>
      )
    }

    return null
  }
)

export const Checkbox = withStaticProperties(CheckboxComponent, {
  Indicator: CheckboxIndicator,
})
