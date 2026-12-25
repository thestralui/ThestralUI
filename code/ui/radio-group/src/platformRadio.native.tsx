import {
  ControlInput,
  getNativeCapabilities,
  isThestralUIElement,
} from '@thestralui/core'
import type { useRadioGroupItem } from '@thestralui/radio-headless'
import type { RadioGroupItemProps } from './RadioGroup'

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
  const label = props['aria-label'] ?? props.accessibilityLabel ?? value
  const android = getNativeCapabilities().platform === 'android'
  return (
    <ControlInput
      component="RadioGroup"
      ref={frameAttrs.ref}
      testID={props.testID}
      onLayout={props.onLayout}
      label={android ? '' : label}
      // The inline iOS control normally stretches across a column. In a
      // horizontal group, share the main axis between the labels instead.
      style={
        !android && orientation === 'horizontal' ? { flex: 1, minWidth: 44 } : undefined
      }
      accessibilityLabel={label}
      value={checked}
      disabled={frameAttrs.disabled}
      onPress={frameAttrs.onPress}
    />
  )
}
