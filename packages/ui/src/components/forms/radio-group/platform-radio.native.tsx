import { ControlInput } from '../../../styling/controlInput'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { getVariableValue } from '../../../styling/createVariable'
import { useTheme } from '../../../styling/theme/useTheme'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import type { RadioGroupContextValue, useRadioGroupItem } from './radio-group.headless'
import { useDirection } from '../../../hooks/use-direction'
import { Children, type ComponentProps } from 'react'
import type { RadioGroupItemProps, RadioGroupProps } from './radio-group.parts'

function ChoiceInput({
  accentColor,
  onItemKeyDown,
  onGroupKeyDown,
  ...props
}: ComponentProps<typeof ControlInput> & {
  onItemKeyDown?: RadioGroupItemProps['onKeyDown']
  onGroupKeyDown?: RadioGroupProps['onKeyDown']
}) {
  const direction = useDirection(props.direction, null)
  const theme = useTheme()
  const accent =
    accentColor == null
      ? undefined
      : (theme[accentColor]?.val ?? getVariableValue(accentColor, 'color'))
  // Expo sends a direct event. Bubble the fallback to the group here.
  // Android's regular onKeyDown already bubbles through React Native.
  const hostProps = {
    ...props.hostProps,
    onInputKeyDown(event: Parameters<NonNullable<RadioGroupProps['onKeyDown']>>[0]) {
      onItemKeyDown?.(event)
      if (!event.isPropagationStopped?.()) onGroupKeyDown?.(event)
    },
  }
  return (
    <ControlInput
      {...props}
      hostProps={hostProps}
      {...(props.options && onGroupKeyDown && { radioKeyEvents: true })}
      accentColor={accent}
      direction={direction}
    />
  )
}

// Contiguous choices share a single-selection list and its trailing checkmark.
// Keep individual hosts for spaced items and items with their own refs or behavior.
export function renderPlatformRadioList(
  props: RadioGroupProps,
  group: RadioGroupContextValue
) {
  // A styled group passes resolved layout on style. An unstyled group may
  // supply the same props directly. Leave composite styles to the frame.
  const style = props.style as
    | { gap?: number; rowGap?: number; flexDirection?: string }
    | undefined
  if (
    getNativeCapabilities().platform !== 'ios' ||
    group.orientation !== 'vertical' ||
    Array.isArray(style) ||
    (props.rowGap ?? style?.rowGap ?? props.gap ?? style?.gap ?? 0) !== 0 ||
    (props.flexDirection ?? style?.flexDirection ?? 'column') !== 'column' ||
    props.asChild
  )
    return null
  const options: { label: string; value: string; disabled?: boolean; testID?: string }[] =
    []
  let separate = false
  Children.forEach(props.children, (child) => {
    if (child == null || separate) return
    if (
      !isThestralUIElement(child) ||
      child.type.staticConfig.displayName !== 'RadioGroupItem'
    ) {
      separate = true
      return
    }
    // styled() inherits the item's display name. Let custom skins render so
    // their defaults and variants run before the individual host is chosen.
    const config = child.type.staticConfig
    const defaults = config.defaultProps
    if (
      !config.isHOC ||
      config.parentStaticConfig?.isStyledHOC ||
      defaults?.disabled != null ||
      defaults?.onPress ||
      defaults?.onLongPress ||
      defaults?.['aria-label'] != null ||
      defaults?.accessibilityLabel != null ||
      defaults?.id != null ||
      defaults?.testID != null
    ) {
      separate = true
      return
    }
    const item: RadioGroupItemProps = child.props
    for (const key in item) {
      if (
        key !== 'value' &&
        key !== 'aria-label' &&
        key !== 'accessibilityLabel' &&
        key !== 'disabled' &&
        key !== 'testID'
      ) {
        separate = true
        return
      }
    }
    options.push({
      value: item.value,
      label: item['aria-label'] ?? item.accessibilityLabel ?? item.value,
      disabled: item.disabled,
      testID: item.testID,
    })
  })
  if (separate || options.length < 2) return null
  return (
    <ChoiceInput
      component="RadioGroup"
      accentColor={group.accentColor}
      onGroupKeyDown={props.onKeyDown}
      label={props['aria-label'] ?? props.accessibilityLabel}
      options={options}
      value={group.value ?? false}
      disabled={group.disabled}
      onChange={(value) => {
        if (typeof value === 'string' && value !== group.value) group.onChange?.(value)
      }}
    />
  )
}

export function renderPlatformRadio(
  props: RadioGroupItemProps,
  { frameAttrs, checked, orientation }: ReturnType<typeof useRadioGroupItem>,
  indicatorName: string
) {
  const { children, activeStyle, activeTheme, value } = props
  const custom =
    props.asChild ||
    props.onLongPress ||
    activeStyle ||
    (activeTheme && activeTheme !== 'brand') ||
    (children != null &&
      (!isThestralUIElement(children) ||
        children.type.staticConfig.displayName !== indicatorName ||
        children.props.children != null ||
        children.props.forceMount ||
        children.props.style))
  if (custom) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        '[ThestralUI] RadioGroup native cannot render a custom indicator, active style, long-press handler or asChild. Using the drawn radio button.'
      )
    }
    return null
  }
  const labelledBy = frameAttrs['aria-labelledby']
  const label =
    frameAttrs['aria-label'] ??
    props.accessibilityLabel ??
    (labelledBy ? undefined : value)
  const caption =
    props.id &&
    frameAttrs['aria-label'] &&
    !props['aria-label'] &&
    !props.accessibilityLabel
  const android = getNativeCapabilities().platform === 'android'
  return (
    <ChoiceInput
      component="RadioGroup"
      ref={frameAttrs.ref}
      testID={props.testID}
      onLayout={props.onLayout}
      onItemKeyDown={frameAttrs.onKeyDown}
      hostProps={Object.fromEntries(
        Object.entries(props).filter(
          ([key]) =>
            (android && key === 'onKeyDown') ||
            /^(onFocus|onBlur|accessibilityHint|accessibilityState|accessibilityLanguage|accessibilityLabelledBy|aria-required|aria-labelledby|aria-describedby|focusable)$/.test(
              key
            )
        )
      )}
      labelledBy={labelledBy}
      label={android || labelledBy || caption ? '' : label}
      // The inline iOS control normally stretches across a column. In a
      // horizontal group, share the main axis between the labels instead.
      layoutProps={props}
      style={[
        !android &&
          orientation === 'horizontal' &&
          props.flex == null && { flex: 1, minWidth: 44 },
        props.style,
      ]}
      accessibilityLabel={label}
      value={checked}
      disabled={frameAttrs.disabled}
      onPress={frameAttrs.onPress}
    />
  )
}
