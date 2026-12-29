'use client'
import { html } from '../../../styling/html/html'
import { inputRange } from '../../../../../core/src/controls/range'
import { fieldValue } from '../../../runtime/ports/input-controls'
import { Frame, common } from '../input/input-controls'
import type { SystemSliderProps } from './system-slider.types'

export function SystemSlider(props: SystemSliderProps) {
  const { min, max, step, value } = inputRange(
    props.value,
    props.min,
    props.max,
    props.step
  )
  return (
    <Frame {...props}>
      {(scheme) => (
        <html.input
          {...common(props)}
          type="range"
          data-scheme={scheme}
          min={min}
          max={max}
          step={step ?? 'any'}
          value={String(value)}
          onChange={(e) => props.onValueChange(Number(fieldValue(e)))}
        />
      )}
    </Frame>
  )
}
