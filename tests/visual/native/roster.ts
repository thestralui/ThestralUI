// This additional presentation has its own bare iOS references. It isn't
// part of the cross-platform control matrix.
export const popupWithStatusBar = 'PopUpButtonWithStatusBar'

export const inputCases = [
  'SystemToggleOn',
  'SystemToggleOff',
  'SystemSlider',
  'SystemStepper',
  'SystemSegmentedControl',
  'SystemPickerMenu',
  'SystemPickerWheel',
  'SystemPickerInline',
  'SystemPickerRadio',
  'SystemDatePicker',
  'SystemTimePicker',
  'SystemDateTimeWheels',
  'SystemDateInline',
  'SystemColorWell',
  'SystemColorPicker',
  'TextFieldFocused',
] as const

export const navigationCases = [
  'NavigationBar',
  'NavigationLargeTitle',
  'NavigationToolbar',
  'NavigationSearchField',
  'NavigationTabs',
  'NavigationHeaderCircle',
  'NavigationAccessoryButton',
  'SheetMedium',
  'SheetLarge',
  'SheetFit',
] as const

export const nativeCases = [
  'GlassButton',
  'Glass',
  'GlassGroup',
  'GlassBackdrop',
  'SystemFilterChip',
  'PullDownButton',
  'PopUpButton',
  'ContextMenu',
  'EditMenu',
  'SelectableText',
  'Alert',
  'AlertTextField',
  'ActionSheet',
  ...navigationCases,
  ...inputCases,
  'PageIndicator',
  'Gauge',
  'Chart',
  'WebView',
  'SystemSymbol',
  'SwipeActionRow',
  'SystemServiceButton',
  'Map',
  'LivePhoto',
  'ShareSheet',
] as const

export type NativeCase = (typeof nativeCases)[number]
