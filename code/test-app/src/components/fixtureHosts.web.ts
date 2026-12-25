// Use the same web hosts as the app's react-native webpack alias, including
// its single shared responder registry. No native gesture driver runs on web.
export { default as Animated } from 'react-native-web/dist/exports/Animated'
export { default as Appearance } from 'react-native-web/dist/exports/Appearance'
export { default as Linking } from 'react-native-web/dist/exports/Linking'
export { default as Modal } from 'react-native-web/dist/exports/Modal'
export { default as Pressable } from 'react-native-web/dist/exports/Pressable'
export { default as ScrollView } from 'react-native-web/dist/exports/ScrollView'
export { default as StyleSheet } from 'react-native-web/dist/exports/StyleSheet'
export { default as Text } from 'react-native-web/dist/exports/Text'
export { default as View } from 'react-native-web/dist/exports/View'
export { default as useWindowDimensions } from 'react-native-web/dist/exports/useWindowDimensions'

export function hasNativeGestureHandler() {
  return false
}
