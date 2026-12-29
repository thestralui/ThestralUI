import { isAndroid } from '../constants/index'
import { SystemPicker as applePicker } from '@thestralui/ui/components/forms/select/system-picker.ios'
import { SystemPicker as materialPicker } from '@thestralui/ui/components/forms/select/system-picker.native'
import { SystemSegmentedControl as appleSegmentedControl } from '@thestralui/ui/components/forms/segmented-control/system-segmented-control.ios'
import { SystemSegmentedControl as materialSegmentedControl } from '@thestralui/ui/components/forms/segmented-control/system-segmented-control.native'
import { SystemDatePicker as appleDatePicker } from '@thestralui/ui/components/forms/date-picker/system-date-picker.ios'
import { SystemDatePicker as materialDatePicker } from '@thestralui/ui/components/forms/date-picker/system-date-picker.native'
import { SystemSlider as appleSlider } from '@thestralui/ui/components/forms/slider/system-slider.ios'
import { SystemSlider as materialSlider } from '@thestralui/ui/components/forms/slider/system-slider.native'
import { SystemStepper as appleStepper } from '@thestralui/ui/components/forms/stepper/system-stepper.ios'
import { SystemStepper as materialStepper } from '@thestralui/ui/components/forms/stepper/system-stepper.native'
import { SystemToggle as appleToggle } from '@thestralui/ui/components/forms/switch/system-toggle.ios'
import { SystemToggle as materialToggle } from '@thestralui/ui/components/forms/switch/system-toggle.native'
import { SystemColorWell as appleColorWell } from '@thestralui/ui/components/forms/color-well/system-color-well.ios'
import { SystemColorWell as materialColorWell } from '@thestralui/ui/components/forms/color-well/system-color-well.native'
export const SystemPicker = isAndroid ? materialPicker : applePicker
export const SystemSegmentedControl = isAndroid
  ? materialSegmentedControl
  : appleSegmentedControl
export const SystemDatePicker = isAndroid ? materialDatePicker : appleDatePicker
export const SystemSlider = isAndroid ? materialSlider : appleSlider
export const SystemStepper = isAndroid ? materialStepper : appleStepper
export const SystemToggle = isAndroid ? materialToggle : appleToggle
export const SystemColorWell = isAndroid ? materialColorWell : appleColorWell
