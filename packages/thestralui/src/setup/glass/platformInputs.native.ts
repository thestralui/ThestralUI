import { isAndroid } from '@thestralui/constants'
import { SystemPicker as applePicker } from './systemPicker.ios'
import { SystemPicker as materialPicker } from './systemPicker.native'
import { SystemSegmentedControl as appleSegmentedControl } from './InputControls.ios'
import { SystemSegmentedControl as materialSegmentedControl } from './systemSegmentedControl.native'
import { SystemDatePicker as appleDatePicker } from './systemDatePicker.ios'
import { SystemDatePicker as materialDatePicker } from './systemDatePicker.native'
import { SystemSlider as appleSlider } from './systemSlider.ios'
import { SystemSlider as materialSlider } from './systemSlider.native'
import { SystemStepper as appleStepper } from './systemStepper.ios'
import { SystemStepper as materialStepper } from './systemStepper.native'
import { SystemToggle as appleToggle } from './systemToggle.ios'
import { SystemToggle as materialToggle } from './systemToggle.native'
import { SystemColorWell as appleColorWell } from './systemColorWell.ios'
import { SystemColorWell as materialColorWell } from './systemColorWell.native'
export const SystemPicker = isAndroid ? materialPicker : applePicker
export const SystemSegmentedControl = isAndroid
  ? materialSegmentedControl
  : appleSegmentedControl
export const SystemDatePicker = isAndroid ? materialDatePicker : appleDatePicker
export const SystemSlider = isAndroid ? materialSlider : appleSlider
export const SystemStepper = isAndroid ? materialStepper : appleStepper
export const SystemToggle = isAndroid ? materialToggle : appleToggle
export const SystemColorWell = isAndroid ? materialColorWell : appleColorWell
