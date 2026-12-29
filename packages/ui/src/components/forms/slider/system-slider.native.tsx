import type { SystemSliderProps } from './system-slider.types'
import { NumericInput } from '../input/input-controls.native'
export function SystemSlider(props: SystemSliderProps) {
  return <NumericInput kind="slider" props={props} />
}
