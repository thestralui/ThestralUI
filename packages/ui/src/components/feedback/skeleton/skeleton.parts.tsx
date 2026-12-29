import { hasTextFeature } from '../../../runtime/ports/text-features'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getToken } from '../../../styling/config'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { SystemTextPlaceholder } from '../../../styling/systemComponents'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useReducedMotion } from '../../../styling/motion/useReducedMotion'
import { View } from '../../../styling/types/native-view'
import { type GetProps, type SizeTokens, type Token } from '../../../styling/types/types'
import { useDirection } from '../../../hooks/use-direction'
import { useEffect, useState } from 'react'

const sizeTokens = { xs: '2', sm: '3', md: '4', lg: '6', xl: '8' } as const

type ViewProps = GetProps<typeof View>

type SkeletonOptions = {
  children?: never
  /** The outline of the content being loaded. */
  shape?: 'text' | 'circle' | 'rect'
  /** Number of placeholder rows for the text shape. */
  lines?: number
  /** Row or rectangle height, or the diameter of a circle. */
  size?: keyof typeof sizeTokens | SizeTokens | number
  /** Reading direction for the text rows and shimmer. */
  dir?: 'ltr' | 'rtl'
}

export type SkeletonProps = ViewProps & SkeletonOptions

const Surface = styled(View, {
  displayName: 'Skeleton',
  position: 'relative',
  overflow: 'hidden',
  backgroundColor: 'color/12',
  borderRadius: '2',
  flexShrink: 0,
})

const Highlight = styled(View, {
  displayName: 'SkeletonHighlight',
  position: 'absolute',
  alignSelf: 'center',
  width: '50%',
  height: '100%',
  backgroundColor: 'color/16',
  pointerEvents: 'none',
})

function NativeHighlight({
  direction,
  pass,
}: {
  direction: 'ltr' | 'rtl'
  pass: number
}) {
  const [width, setWidth] = useState(0)
  // Native Animated transform nodes require numeric distances on Android.
  // This band occupies half the surface, so 1.5 band widths clears its edge.
  const travel = width * (direction === 'rtl' ? -1.5 : 1.5)
  return (
    <Highlight
      key={`${travel}-${pass}`}
      aria-hidden
      opacity={width ? 1 : 0}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      x={`${travel}px enter:${-travel}px`}
      transition="transform 1200ms linear"
    />
  )
}

export const Skeleton = createStyledHOC(
  Surface,
  (
    {
      shape = 'rect',
      lines = 1,
      size: explicitSize,
      dir,
      'aria-label': ariaLabel,
      accessibilityLabel,
      accessibilityState,
      ...props
    }: SkeletonOptions &
      Pick<ViewProps, 'aria-label' | 'accessibilityLabel' | 'accessibilityState'>,
    ref
  ) => {
    const size = explicitSize ?? '4'
    const dark = useThemeScheme() === 'dark'
    const redacted =
      !isWeb &&
      shape === 'text' &&
      lines === 1 &&
      explicitSize == null &&
      hasTextFeature(getNativeCapabilities(), 'textRedaction')
    const dimension =
      typeof size === 'string' && Object.hasOwn(sizeTokens, size)
        ? sizeTokens[size as keyof typeof sizeTokens]
        : size
    const direction = useDirection(dir)
    const reducedMotion = useReducedMotion()
    const { animationDriver } = useConfiguration()
    const moving =
      !redacted && !reducedMotion && animationDriver && !animationDriver.isStub
    const [pass, setPass] = useState(0)
    useEffect(() => {
      if (!moving) return
      // Only start a new sweep here. The driver interpolates each transform.
      const timer = setInterval(() => setPass((value) => value + 1), 1500)
      return () => clearInterval(timer)
    }, [moving])

    const messages = useMessages()
    const label = ariaLabel ?? accessibilityLabel ?? messages['skeleton.loading']
    const accessibility = isWeb
      ? ({
          dir: direction,
          role: 'progressbar',
          'aria-busy': true,
          'aria-label': label,
        } as const)
      : ({
          accessible: true,
          accessibilityLabel: label,
          accessibilityRole: 'progressbar',
          accessibilityState: { ...accessibilityState, busy: true },
        } as const)
    // SwiftUI redacts the line in its actual body font. The requested width
    // bounds the text, and the containing view retains the busy announcement.
    if (redacted) {
      return (
        <View ref={ref} width="100%" height={22} {...props} {...accessibility} asChild>
          <SystemTextPlaceholder
            configuration={{ label: label || messages['skeleton.loading'], dark }}
          />
        </View>
      )
    }
    const highlight = moving ? (
      process.env.THESTRALUI_TARGET === 'native' ? (
        <NativeHighlight direction={direction} pass={pass} />
      ) : (
        <Highlight
          key={`${direction}-${pass}`}
          aria-hidden
          x={direction === 'rtl' ? '-150% enter:150%' : '150% enter:-150%'}
          transition="transform 1200ms linear"
        />
      )
    ) : null

    const count = Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 1
    if (shape === 'text' && count > 1) {
      return (
        <View
          ref={ref}
          width="100%"
          gap="2"
          direction={direction}
          {...props}
          {...accessibility}
        >
          {Array.from({ length: count }, (_, index) => (
            <Surface
              key={index}
              aria-hidden
              alignSelf="flex-start"
              width={index === count - 1 ? '70%' : '100%'}
              height={dimension}
            >
              {highlight}
            </Surface>
          ))}
        </View>
      )
    }

    const circle = shape === 'circle'
    const radius = circle
      ? (getToken('full' as Token, 'radius') ??
        (typeof dimension === 'string'
          ? getToken(dimension as Token, 'size')
          : undefined) ??
        dimension)
      : '2'
    return (
      <Surface
        ref={ref}
        width={circle ? dimension : '100%'}
        height={dimension}
        borderRadius={radius}
        direction={direction}
        {...props}
        {...accessibility}
      >
        {highlight}
      </Surface>
    )
  }
)
