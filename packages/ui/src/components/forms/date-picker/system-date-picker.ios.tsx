import type { SystemDatePickerProps } from './system-date-picker.types'
import { InputHost } from '../segmented-control/system-segmented-control.ios'
import { useState } from 'react'
export function SystemDatePicker(props: SystemDatePickerProps) {
  const { presentation = 'compact', mode = 'date' } = props
  const [initialDate] = useState(Date.now)
  const finite = (date?: Date) =>
    date && Number.isFinite(date.getTime()) ? date.getTime() : undefined
  const min = finite(props.minimumDate)
  const upper = finite(props.maximumDate)
  const max = min != null && upper != null ? Math.max(min, upper) : upper
  const bounded = Math.min(
    max ?? Infinity,
    Math.max(min ?? -Infinity, finite(props.value) ?? min ?? max ?? initialDate)
  )
  return (
    <InputHost
      key={presentation}
      kind="date"
      common={props}
      config={{ value: bounded, minimumDate: min, maximumDate: max, presentation, mode }}
      change={(ms: number) => {
        if (finite(new Date(ms)) != null) props.onValueChange(new Date(ms))
      }}
      initial={{
        width: 180,
        height: presentation === 'wheels' ? 216 : presentation === 'inline' ? 350 : 44,
      }}
      stretch={presentation !== 'compact'}
    />
  )
}
