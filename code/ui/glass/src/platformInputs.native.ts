import { Platform } from 'react-native'
import * as apple from './InputControls.ios'
import * as material from './InputControls.native'

const controls = Platform.OS === 'ios' ? apple : material

export const {
  SystemPicker,
  SystemSegmentedControl,
  SystemDatePicker,
  SystemSlider,
  SystemStepper,
  SystemToggle,
  SystemColorWell,
} = controls
