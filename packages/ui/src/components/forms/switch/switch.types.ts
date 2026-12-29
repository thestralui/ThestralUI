import type { GetProps } from '../../../styling/types/types'
import type { NativeValue } from '../../../../../core/src/controls/platform'
import type { ViewProps } from '../../../styling/types/native-view'
import type { SwitchExtraProps as HeadlessSwitchExtraProps } from './switch.headless'
import type {
  SwitchProps as NativeSwitchProps,
  ViewStyle,
} from '../../../styling/types/native'
import type { SwitchThumbFrame } from './switch.parts'

export type SwitchSharedProps = {
  /** a skin-owned size name (or px), threaded to the skin frames for styling */
  size?: string | number | boolean
}

export type SwitchBaseProps = ViewProps & SwitchSharedProps

export type SwitchFrameActiveStyleProps = {
  activeStyle?: ViewStyle
  activeTheme?: string | null
}

export type SwitchThumbActiveStyleProps = {
  activeStyle?: GetProps<typeof SwitchThumbFrame>
}

export type SwitchExtraProps = HeadlessSwitchExtraProps & {
  dir?: 'ltr' | 'rtl'
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  nativeProps?: NativeSwitchProps
} & SwitchFrameActiveStyleProps

export type SwitchProps = SwitchBaseProps & SwitchExtraProps

export type SwitchThumbBaseProps = ViewProps

export type SwitchThumbProps = SwitchThumbBaseProps &
  SwitchSharedProps &
  SwitchThumbActiveStyleProps

export type SwitchComponent = (props: any) => any
export type SwitchThumbComponent = (props: any) => any

export type UseSwitchNativeProps = {
  rootProps?: SwitchBaseProps
  id?: string
  hasNativeOverrides?: boolean
  disabled?: boolean
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  nativeProps?: NativeSwitchProps
  checked: boolean
  setChecked: (value: boolean | ((prev: boolean) => boolean)) => void
}
