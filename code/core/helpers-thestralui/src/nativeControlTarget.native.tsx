import {
  isAndroid,
  isNativeDesktop,
  isTV,
  View as WebView,
  type RNViewProps,
} from '@thestralui/web'
import type { ComponentPropsWithRef, ComponentType, ReactElement } from 'react'
import type {
  AccessibilityRole,
  ViewStyle,
  StyleProp,
} from '@thestralui/react-native-types'
import type { NativeControlTarget } from './nativeControlTarget'

type ControlFrameProps = ComponentPropsWithRef<typeof WebView> &
  Pick<RNViewProps, 'onLayout'> & { accessibilityRole?: AccessibilityRole }
const View: ComponentType<ControlFrameProps> = WebView

const minimum = isNativeDesktop || isTV ? 0 : isAndroid ? 48 : 44

// Yoga positions the touch host in its parent. The child's original dimensions,
// paint, padding and content alignment still describe the compact control.
const placement = new Set([
  'alignSelf',
  'aspectRatio',
  'display',
  'direction',
  'flex',
  'flexBasis',
  'flexGrow',
  'flexShrink',
  'position',
  'pointerEvents',
  'left',
  'right',
  'top',
  'bottom',
  'start',
  'end',
  'transform',
  'transformOrigin',
  'zIndex',
])

type FrameStyle = Record<string, unknown>

function distribute(style: StyleProp<ViewStyle>, host: FrameStyle, mark: FrameStyle) {
  if (Array.isArray(style)) {
    for (const layer of style) distribute(layer, host, mark)
  } else if (style && typeof style === 'object') {
    for (const key in style) {
      const value = (style as ViewStyle)[key as keyof ViewStyle]
      if (placement.has(key) || key.startsWith('margin') || key.startsWith('inset')) {
        host[key] = value
      } else if (key === 'width' || key === 'height') {
        host[key] = value
        mark[key] = value
      } else {
        mark[key] = value
        if (
          key === 'maxWidth' ||
          key === 'maxHeight' ||
          key === 'minWidth' ||
          key === 'minHeight'
        ) {
          host[key] = typeof value === 'number' ? Math.max(minimum, value) : value
        }
      }
    }
  }
}

function targetInset(side: number, min: unknown, max: unknown) {
  const lower = typeof min === 'number' ? min : 0
  const upper = typeof max === 'number' ? max : Infinity
  return Math.max(0, minimum - Math.max(lower, Math.min(side, upper))) / 2
}

function ControlFrame({
  ref,
  onLayout,
  children,
  style,
  ...props
}: ControlFrameProps): ReactElement {
  const host: FrameStyle = {
    minWidth: minimum,
    minHeight: minimum,
    alignItems: 'center',
    justifyContent: 'center',
  }
  const mark: FrameStyle = {}
  distribute(style as StyleProp<ViewStyle>, host, mark)
  // Relative and flex sizes are explicitly controlled by the parent. Keep
  // their percentage basis and flex negotiation on the original view.
  if (
    typeof mark.width !== 'number' ||
    typeof mark.height !== 'number' ||
    host.flex ||
    host.flexGrow ||
    host.flexShrink ||
    host.flexBasis != null ||
    host.aspectRatio != null
  ) {
    return (
      <View {...props} ref={ref} onLayout={onLayout} style={style}>
        {children}
      </View>
    )
  }

  // Slider positions its absolute thumb from the measured mark, including
  // its edge offsets in RTL and vertical layouts. Grow around that mark.
  const anchorMark =
    (props.role === 'slider' || props.accessibilityRole === 'adjustable') &&
    host.position === 'absolute'
  if (anchorMark) {
    const left = host.marginLeft ?? host.marginHorizontal ?? host.margin ?? 0
    const right = host.marginRight ?? host.marginHorizontal ?? host.margin ?? 0
    const top = host.marginTop ?? host.marginVertical ?? host.margin ?? 0
    const lower = host.marginBottom ?? host.marginVertical ?? host.margin ?? 0
    if (
      typeof left !== 'number' ||
      typeof right !== 'number' ||
      typeof top !== 'number' ||
      typeof lower !== 'number'
    ) {
      return (
        <View {...props} ref={ref} onLayout={onLayout} style={style}>
          {children}
        </View>
      )
    }
    const dx = targetInset(mark.width, mark.minWidth, mark.maxWidth)
    const dy = targetInset(mark.height, mark.minHeight, mark.maxHeight)
    host.marginLeft = left - dx
    host.marginRight = right - dx
    host.marginTop = top - dy
    host.marginBottom = lower - dy
  }
  return (
    <View {...props} ref={ref} onLayout={anchorMark ? undefined : onLayout} style={host}>
      <View
        pointerEvents="none"
        accessible={false}
        onLayout={anchorMark ? onLayout : undefined}
        style={mark}
      >
        {children}
      </View>
    </View>
  )
}

export const nativeControlTarget: NativeControlTarget = minimum
  ? {
      minimum,
      minimumFrame: { minWidth: minimum, minHeight: minimum },
      host: { render: <ControlFrame /> },
    }
  : { minimum: 0 }
