import type { ComponentType, InputHTMLAttributes, RefAttributes } from 'react'
import type {
  ImageProps,
  PressableProps,
  ScrollViewProps,
  SwitchProps,
  ViewProps,
} from '@thestralui/react-native-types'
import * as Browser from 'react-native-web'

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

// Use the actual web hosts, including their imperative methods and refs.
// Keep the declarations usable in a browser project without react-native.
type BrowserControl<Props, Host = HTMLElement> = ComponentType<
  Props & RefAttributes<Host>
>

export const Pressable: BrowserControl<PressableProps> = Browser.Pressable
export const ScrollView: BrowserControl<ScrollViewProps> = Browser.ScrollView
export const Switch: BrowserControl<SwitchProps, HTMLInputElement> = Browser.Switch
export const Image: BrowserControl<ImageProps> = Browser.Image
export const ActivityIndicator: BrowserControl<
  ViewProps & {
    animating?: boolean
    color?: string
    hidesWhenStopped?: boolean
    size?: 'small' | 'large' | number
  }
> = Browser.ActivityIndicator
export const TextInput: BrowserControl<
  Omit<InputHTMLAttributes<HTMLInputElement>, 'style'> &
    Pick<ViewProps, 'accessibilityLabel' | 'testID' | 'style'> & {
      editable?: boolean
      multiline?: boolean
      secureTextEntry?: boolean
      onChangeText?: (text: string) => void
    },
  HTMLInputElement | HTMLTextAreaElement
> = Browser.TextInput

export const Animated = {
  View,
  Text,
}

export const PanResponder = () => {
  return null
}

export const Keyboard = {}
export const Linking = {}
