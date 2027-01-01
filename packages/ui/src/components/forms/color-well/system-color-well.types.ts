import type { ControlProps, SystemFieldProps } from '../input/input-control-types'
/** An opaque sRGB color in #rrggbb format. */
export type SystemColorWellProps = ControlProps<string> &
  SystemFieldProps & {
    /** Size the Material button to its swatch and value in a wrapping row. */
    androidFitContent?: boolean
  }
