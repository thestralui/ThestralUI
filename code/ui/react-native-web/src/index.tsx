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
