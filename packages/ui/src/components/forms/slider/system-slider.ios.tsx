import type { SystemSliderProps } from './system-slider.types'
import { InputHost } from '../segmented-control/system-segmented-control.ios'
import { useId, useState } from 'react'
import { inputRange } from '../../../../../core/src/controls/range'
export function SystemSlider(props: SystemSliderProps) {
  const range = inputRange(props.value, props.min, props.max, props.step)
  // UIKit needs the last reachable tick as its upper bound. A partial
  // interval would leave a movable thumb even when only the minimum fits.
  const max = range.step
    ? inputRange(range.max, range.min, range.max, range.step).value
    : range.max
  const sliderID = useId()
  // Capture the acknowledgement with the owner's value. Measuring the
  // native input must not acknowledge an edit on the owner's behalf.
  const [events] = useState(() => {
    let count = 0
    return {
      get count() {
        return count
      },
      record(next: number) {
        count = next
      },
    }
  })
  return (
    <InputHost
      kind="slider"
      common={props}
      config={{ ...range, max, sliderID, sliderEventCount: events.count }}
      stretch
      initial={{ width: 180, height: 44 }}
      change={(value, eventCount) => {
        if (eventCount != null) events.record(eventCount)
        props.onValueChange(inputRange(value, range.min, range.max, range.step).value)
      }}
    />
  )
}
