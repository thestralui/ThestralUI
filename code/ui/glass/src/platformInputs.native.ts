import { getNativeCapabilities } from '@thestralui/constants'
import * as apple from './InputControls.ios'
import * as material from './InputControls.native'

const controls = getNativeCapabilities().platform === 'ios' ? apple : material

export const {
  SystemPicker,
  SystemSegmentedControl,
  SystemDatePicker,
  SystemSlider,
  SystemStepper,
  SystemToggle,
  SystemColorWell,
} = controls
