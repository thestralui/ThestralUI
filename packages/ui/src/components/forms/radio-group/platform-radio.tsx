import { View } from '../../../styling/types/native-view'
import { LabelFrame } from '../../typography/label'
import type { RadioGroupContextValue, useRadioGroupItem } from './radio-group.headless'
import type { RadioGroupItemProps, RadioGroupProps } from './radio-group.parts'

export function renderPlatformRadioList(
  _props: RadioGroupProps,
  _group: RadioGroupContextValue
) {
  return null
}

export function renderPlatformRadio(
  props: RadioGroupItemProps,
  { bubbleInput, frameAttrs }: ReturnType<typeof useRadioGroupItem>,
  _indicatorName: string
) {
  const { children, ...inputProps } = props
  return (
    <LabelFrame
      display="inline-flex"
      minWidth={24}
      minHeight={24}
      className="t_press_target"
    >
      <View {...inputProps} ref={frameAttrs.ref} render={bubbleInput} />
      {children}
    </LabelFrame>
  )
}
