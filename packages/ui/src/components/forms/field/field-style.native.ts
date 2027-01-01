import { PlatformColor } from '../../../styling/ports/native-host'
import { isAndroid } from '../../../runtime/environment'
import { nativeControlTarget } from '../../native-control-target'

// Native text hosts do not inherit the foreground from the field container.
export const fieldText = { color: 'color' } as const
export const fieldLabel = {
  ...fieldText,
  accessibilityRole: 'text',
  ...nativeControlTarget.minimumFrame,
  textAlignVertical: 'center',
} as const

export const floatsLabel = isAndroid
const body = { family: 'System', size: 17 } as const
export const inlineLabelStyle = isAndroid
  ? {}
  : {
      // A Text host places its line at the top of a minimum-height box on
      // iOS. Leave the line intrinsic and extend its press area instead.
      minHeight: 0,
      hitSlop: { top: 12, bottom: 12 },
      fontSize: body.size,
      fontFamily: body.family,
      get color() {
        return PlatformColor?.('labelColor') ?? 'color'
      },
    }
