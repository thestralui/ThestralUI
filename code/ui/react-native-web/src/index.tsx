export * from '@thestralui/react-native-use-responder-events'
export { usePressEvents } from '@thestralui/react-native-use-pressable'
export { View, Text } from './Hosts'
import { View, Text } from './Hosts'
import type { SyntheticEvent } from 'react'

type PressHandler = (event: SyntheticEvent<HTMLElement>) => void

export type PressResponderConfig = {
  cancelable?: boolean | null
  disabled?: boolean | null
  delayLongPress?: number | null
  delayPressStart?: number | null
  delayPressEnd?: number | null
  onPress?: PressHandler
  onLongPress?: PressHandler
  onPressMove?: PressHandler
  onPressStart?: PressHandler
  onPressEnd?: PressHandler
  onPressChange?: (active: boolean) => void
}

export * from './Dimensions'

export const Platform = {
  OS: 'web',

  select(obj) {
    return obj.web
  },
}

export const StyleSheet = {
  create(obj) {
    return obj
  },
}

export {
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  TextInput,
  Switch,
} from './Controls'

export const Animated = {
  View,
  Text,
}

export const PanResponder = () => {
  return null
}

export const Keyboard = {}
export const Linking = {}
