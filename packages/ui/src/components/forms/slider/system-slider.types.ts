import type { NumericControlProps } from '../input/input-control-types'
export type SystemSliderProps = NumericControlProps & {
  /** Localized reading of the current value, including units, for the Material thumb. */
  androidValueText?: string
}
