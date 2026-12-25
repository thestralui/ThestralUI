// Public component routes are captured separately from the lower-level glass hosts.
export const wiringCases = [
  'NativeButtons',
  'NativeSelect',
  'NativeSlider',
  'NativeRange',
  'NativeSegments',
  'NativeMultiSegments',
  'NativeSwitch',
  'NativeSpinner',
  'NativeDialog',
  'NativePopover',
  'NativeSnackbar',
  'NativeToast',
] as const

export type WiringCase = (typeof wiringCases)[number]
