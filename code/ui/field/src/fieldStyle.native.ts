import { isAndroid } from '@thestralui/core'
import { PlatformColor } from 'react-native'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'

// Native text hosts do not inherit the foreground from the field container.
export const fieldText = { color: 'color' } as const
export const fieldLabel = {
  ...fieldText,
  ...nativeControlTarget.minimumFrame,
  textAlignVertical: 'center',
} as const

export const floatsLabel = isAndroid
export const inlineLabelStyle = isAndroid
  ? {}
  : { fontSize: 17, fontFamily: 'System', color: PlatformColor('labelColor') }
