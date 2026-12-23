import { isAndroid } from '@thestralui/constants'
import * as apple from './InputControls.ios'
import * as material from './InputControls.native'

const controls = isAndroid ? material : apple

export const {
  SystemPicker,
  SystemSegmentedControl,
  SystemDatePicker,
  SystemSlider,
  SystemStepper,
  SystemToggle,
  SystemColorWell,
} = controls
