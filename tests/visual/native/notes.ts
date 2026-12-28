import type { NativeCase } from './roster'
import type { families } from '../matrix'

export const notes: Partial<Record<keyof typeof families, string>> = {
  Avatar: 'The native Image uses a bundled PNG of the web fixture’s SVG mark.',
  Breadcrumbs: 'Issue: Only the English trail is visible. The Arabic trail is missing.',
  Button:
    'Issue: The gradient panel includes two GlassButtons. On iOS the “Regular glass” text appears directly on the gradient without a visible frosted panel.',
  Checkbox:
    'Issue: The checkmark has little contrast against its blue fill in both schemes.',
  ContextMenu: 'The interaction uses a long press on the trigger.',
  Field:
    'Issue: The “Contact address” label is black on a nearly black background in dark mode.',
  Forms: 'Issue: The “Email” label is black on a nearly black background in dark mode.',
  RadioGroup:
    'Issue: The selected dot has little contrast in both schemes. The square radio outlines nearly disappear in dark mode.',
  Select:
    'Issue: Options continue below the bordered list after Record 5. On Android the list runs behind the navigation bar.',
  Separator: 'Issue: The dividers are very faint in light mode.',
  Toast:
    'The Android scroll indicator was fading during capture. A two-second wait lets it disappear in both schemes.',
  ToggleGroup:
    'Issue: Center, Right and Watch wrap in the middle of the word in both orientations.',
  Tooltip: 'Native tooltips render only their triggers. The hover bubble is web-only.',
}

const sheet = 'Reading list presented at the requested UIKit or Material detent.'

export const nativeNotes: Record<NativeCase, string> = {
  GlassButton:
    'Three UIButton styles in both iOS designs and Material buttons on Android.',
  Glass:
    'The system supplies the material over the clock, including blur in compatibility mode.',
  GlassGroup: 'Three controls share a grouped background where the platform supports it.',
  GlassBackdrop: 'The registered backdrop supplies the clock behind the native material.',
  SystemFilterChip: 'Two compact filter actions with disclosure and favorite symbols.',
  PullDownButton:
    'The system action menu includes a checked item and an unavailable action.',
  PopUpButton: 'Transit is selected in the native single-choice menu.',
  ContextMenu: 'Long press presents the system context menu on Central Station.',
  EditMenu: 'The system editing menu combines Copy and custom actions.',
  SelectableText:
    'The platform text view selects a word and presents its editing actions.',
  Alert: 'A system alert presents Cancel and Save.',
  AlertTextField: 'The rename dialog opens with the trip title editor focused.',
  ActionSheet:
    'Trip options are anchored to the trigger on iOS. Android opens a Material bottom sheet.',
  ShareSheet: 'The system share chooser opens without sending anything.',
  NavigationBar: 'Library with Back and Add actions.',
  NavigationLargeTitle: 'The large title is expanded at the top of the document.',
  NavigationToolbar: 'Share, Save and Edit appear at the bottom edge.',
  NavigationSearchField: 'The system search editor has focus with the keyboard open.',
  NavigationTabs: 'Library is selected and the Saved tab has a badge.',
  NavigationHeaderCircle: 'A 54-point circular Add action.',
  NavigationAccessoryButton:
    'Add accompanies the tab bar where supported. The legacy iOS tab bar has no accessory slot.',
  SheetMedium: sheet,
  SheetLarge: sheet,
  SheetFit: sheet,
  SystemToggleOn: 'Reminders are enabled.',
  SystemToggleOff: 'Reminders are disabled.',
  SystemSlider: 'Volume is 5 of 10.',
  SystemStepper: 'Volume is 5 of 10.',
  SystemSegmentedControl: 'The full-width group has Afternoon selected.',
  SystemPickerMenu: 'Afternoon is selected in the open system chooser.',
  SystemPickerWheel: 'The middle value is selected.',
  SystemPickerInline: 'The inline list uses a checkmark.',
  SystemPickerRadio: 'Radio accessories show the single selection.',
  SystemDatePicker: 'The calendar is open on May 18, 2032.',
  SystemTimePicker: 'The time picker is open at 2:30 PM.',
  SystemDateTimeWheels: 'Date and time wheels are displayed together.',
  SystemDateInline: 'The calendar is embedded in the screen.',
  SystemColorWell: 'UIKit color well and a Material swatch action on Android.',
  SystemColorPicker: 'UIKit color picker and a Material RGB dialog on Android.',
  TextFieldFocused: 'Morning walk is the placeholder in the focused system text field.',
  PageIndicator: 'The third of seven pages is selected at two widths.',
  Gauge: 'Native meters show distance, capacity and progress.',
  Chart: 'Swift Charts renders the two data series. Android has no platform chart.',
  WebView: 'The platform web view displays local HTML with a matching color scheme.',
  SystemSymbol: 'System symbols use SF Symbols on iOS and vector drawables on Android.',
  SwipeActionRow: 'A left swipe reveals Delete. Android holds the touch during capture.',
  SystemServiceButton: 'Apple account and payment controls are available only on iOS.',
  Map: 'MapKit shows the Ferry Building. The offline Android build has no Maps SDK.',
  LivePhoto: 'The paired image and movie are at rest. Android has only the still image.',
}
