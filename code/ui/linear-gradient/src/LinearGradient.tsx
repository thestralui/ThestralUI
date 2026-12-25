import { androidMediaSize } from '@thestralui/web/internal-runtime'
import type { ColorTokens, GetProps, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  getTokens,
  getVariableValue,
  isWeb,
  normalizeColor,
  Slottable,
  styled,
  useTheme,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import type { ViewStyle } from '@thestralui/react-native-types'

import type { LinearGradientPoint } from './linear-gradient'
import { LinearGradient as GradientBackground } from './linear-gradient'

export type LinearGradientExtraProps = {
  colors?: (ColorTokens | ThemeTokens | (string & {}))[]
  locations?: number[] | null
  start?: LinearGradientPoint | null
  end?: LinearGradientPoint | null
}

const LinearGradientFrame = styled(YStack, {
  displayName: 'LinearGradient',
  overflow: 'hidden',
  position: 'relative',
  ...(isWeb && { isolation: 'isolate' }),
})

export const LinearGradient = createStyledHOC(
  LinearGradientFrame,
  (
    propsIn: Omit<GetProps<typeof LinearGradientFrame>, keyof LinearGradientExtraProps> &
      LinearGradientExtraProps,
    ref
  ) => {
    const {
      start,
      end,
      colors: colorsProp = ['#000', '#fff'],
      locations,
      children,
      ...stackProps
    } = propsIn
    const theme = useTheme()
    if (stackProps.passThrough) return <>{children}</>
    const colorTokens = getTokens().color

    let stops = locations
    let colors =
      colorsProp?.map((c) => {
        const token = theme[c]
        return (
          (typeof token?.get === 'function' ? token.get('web') : undefined) ??
          (Object.hasOwn(colorTokens, c)
            ? getVariableValue(colorTokens[c])
            : undefined) ??
          c
        )
      }) || []

    if (process.env.NODE_ENV !== 'production') {
      if (
        colors.some((c) => {
          const normalized = normalizeColor(c)
          if (!normalized) {
            return true
          }
        })
      ) {
        console.error(
          `LinearGradient: "colors" prop contains invalid color tokens: ${colors} fallback to default colors: ["#000", "#fff"]`
        )
        colors = ['#000', '#fff']
        stops = undefined
      }
    }

    const height = androidMediaSize(stackProps.height, stackProps)
    const width = androidMediaSize(stackProps.width, stackProps)
    return (
      <LinearGradientFrame
        ref={ref as any}
        {...(height && stackProps.bottom == null && { top: height.origin })}
        {...(width && stackProps.right == null && { left: width.origin })}
        {...stackProps}
        {...(stackProps.position === 'static' && { position: 'relative' })}
        {...(height && { height: height.size })}
        {...(width && { width: width.size })}
      >
        <GradientBackground
          pointerEvents="none"
          start={start}
          end={end}
          colors={colors}
          locations={stops}
          initialWidth={
            typeof stackProps.width === 'number' ? stackProps.width : undefined
          }
          initialHeight={
            typeof stackProps.height === 'number' ? stackProps.height : undefined
          }
          style={gradientStyle}
        />
        {stackProps.asChild ? <Slottable>{children}</Slottable> : children}
      </LinearGradientFrame>
    )
  },
  { staticConfig: { inlineProps: new Set(['start', 'end']) } }
)

export type LinearGradientProps = GetProps<typeof LinearGradient>

const gradientStyle: ViewStyle = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  // Keep ordinary inline text in front of the decorative fill on the web.
  zIndex: isWeb ? -1 : 0,
}
