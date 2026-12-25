import { LabelFrame } from '@thestralui/label'
import type {
  RadioGroupContextValue,
  useRadioGroupItem,
} from '@thestralui/radio-headless'
import type { RadioGroupItemProps, RadioGroupProps } from './RadioGroup'

export function renderPlatformRadioList(
  _props: RadioGroupProps,
  _group: RadioGroupContextValue
) {
  return null
}

export function renderPlatformRadio(
  _props: RadioGroupItemProps,
  { bubbleInput }: ReturnType<typeof useRadioGroupItem>,
  _indicatorName: string
) {
  return (
    <LabelFrame
      display="inline-flex"
      minWidth={24}
      minHeight={24}
      className="t_press_target"
    >
      {bubbleInput}
    </LabelFrame>
  )
}
