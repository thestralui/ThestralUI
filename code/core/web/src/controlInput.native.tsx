import { getNativeCapabilities } from '@thestralui/constants'
import { nativeControlView } from '@thestralui/native'
import { processColor, useColorScheme } from 'react-native'
import { createInputHosts, inputKind } from './inputHosts'
import { bindControlInput, type HostProps } from './controlInputFrame'

export const ControlInput = bindControlInput(
  createInputHosts<HostProps>(nativeControlView),
  inputKind,
  () => getNativeCapabilities().platform === 'android',
  function useHostColorScheme() {
    return useColorScheme()
  },
  (color) => processColor(color)
)
