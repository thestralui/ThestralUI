// TODO

export * from '@thestralui/react-native-use-responder-events'
export * from '@thestralui/react-native-use-pressable'
export { View, Text } from '@thestralui/web'
import { View, Text } from '@thestralui/web'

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

export const Pressable = () => {
  return null
}

export const Animated = {
  View,
  Text,
}

export const ActivityIndicator = () => {
  return null
}

export const PanResponder = () => {
  return null
}

export const Switch = () => {
  return null
}

export const TextInput = () => {
  return null
}

export const ScrollView = () => {
  return null
}

export const Keyboard = {}

export const Image = () => {
  return null
}

export const Linking = {}
