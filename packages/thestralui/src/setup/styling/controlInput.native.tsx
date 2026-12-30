import { getNativeCapabilities } from '../constants/index'
import { nativeControlView } from '../native/index'
import {
  processColor,
  useColorScheme,
} from '@thestralui/native/rendering/primitives.native'
import { createInputHosts, inputKind } from '@thestralui/native/system-ui/input-hosts'
import {
  bindControlInput,
  type HostProps,
} from '@thestralui/ui/styling/controlInputFrame'

export const ControlInput = bindControlInput(
  createInputHosts<HostProps>(nativeControlView),
  inputKind,
  () => getNativeCapabilities().platform === 'android',
  function useHostColorScheme() {
    return useColorScheme()
  },
  (color) => processColor(color)
)
