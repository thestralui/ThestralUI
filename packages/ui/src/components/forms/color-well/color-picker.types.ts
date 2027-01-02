import type { Edit, Value } from '../../control.types'
/** An opaque sRGB color. Accepted values are lowercase #rrggbb strings. */
export type ColorPickerProps = Edit &
  Value<string> & {
    /** Size the Android system button to its contents. Defaults to false. */
    androidFitContent?: boolean
  }
