import type { ComponentType } from 'react'
import { TextInput } from 'react-native'

// Keep the native host private to the driver that binds inherited text metrics.
export function createAnimatedTextInput(
  animate: (host: ComponentType<any>) => ComponentType<any>
): ComponentType<any> {
  return animate(TextInput)
}
