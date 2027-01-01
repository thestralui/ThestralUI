import { PlatformColor } from '../../../styling/ports/native-host'
import { isAndroid, isIos } from '../../../runtime/environment'
import { nativeControlTarget } from '../../native-control-target'

// Native text hosts do not inherit the foreground from the field container.
export const fieldText = { color: 'color' } as const
// iOS places the first line at the top of its Text box. Extend the tap
// area around the line instead of pushing the control down by a full row.
const labelHitSlop = { top: 12, bottom: 12 }
export const fieldLabel = {
  ...fieldText,
  accessibilityRole: 'text',
  ...nativeControlTarget.minimumFrame,
  ...(isIos &&
    nativeControlTarget.minimumFrame && {
      minHeight: nativeControlTarget.minimum - labelHitSlop.top - labelHitSlop.bottom,
      hitSlop: labelHitSlop,
    }),
  textAlignVertical: 'center',
} as const

export const floatsLabel = isAndroid
const body = { family: 'System', size: 17 } as const
export const inlineLabelStyle = isAndroid
  ? {}
  : {
      minHeight: 0,
      hitSlop: labelHitSlop,
      fontSize: body.size,
      fontFamily: body.family,
      get color() {
        return PlatformColor?.('labelColor') ?? 'color'
      },
    }
