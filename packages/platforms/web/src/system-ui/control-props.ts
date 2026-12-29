import type { ComponentProps } from 'react'
import type * as Browser from '../react-native-compat'

type Accessibility = {
  id?: string
  accessibilityState?: { disabled?: boolean }
  'aria-disabled'?: boolean
}
export type ViewProps = ComponentProps<typeof Browser.View> & Accessibility
export type PressableProps = ComponentProps<typeof Browser.Pressable> & Accessibility
export type ScrollViewProps = ComponentProps<typeof Browser.ScrollView>
export type ImageProps = ComponentProps<typeof Browser.Image>
export type SwitchProps = ViewProps & {
  value?: boolean
  disabled?: boolean
  onValueChange?(checked: boolean): void
  trackColor?: { true?: string; false?: string }
  thumbColor?: string
}
