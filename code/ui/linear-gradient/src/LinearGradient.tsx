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
  useThemeScheme,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import type { ViewStyle } from '@thestralui/react-native-types'

import type { LinearGradientPoint } from './linear-gradient'
import { LinearGradient as GradientBackground } from './linear-gradient'

export type LinearGradientExtraProps = {
  colors?: (
    | ColorTokens
    | ThemeTokens
    | (string & {})
    | { dynamic: { light: string; dark: string } }
  )[]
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
    if (stackProps.passThrough) return <>{children}</>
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
        <GradientPaint
          pointerEvents="none"
          start={start}
          end={end}
          colors={colorsProp}
          locations={locations}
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

function GradientPaint({
  colors: colorsProp,
  locations,
  ...rest
}: Omit<React.ComponentProps<typeof GradientBackground>, 'colors'> & {
  colors: NonNullable<LinearGradientExtraProps['colors']>
}) {
  const theme = useTheme()
  const scheme = useThemeScheme()
  const colorTokens = getTokens().color

  let stops = locations
  let colors =
    colorsProp
      ?.map((c) => {
        if (typeof c === 'object' && c && 'dynamic' in c)
          return c.dynamic[scheme ?? 'light']
        const token = theme[c]
        return (
          (typeof token?.get === 'function'
            ? isWeb
              ? token.get('web')
              : token.val
            : undefined) ??
          (Object.hasOwn(colorTokens, c)
            ? getVariableValue(colorTokens[c])
            : undefined) ??
          c
        )
      })
      .map((color) => {
        if (typeof color === 'object' && color && 'dynamic' in color)
          return color.dynamic[scheme ?? 'light']
        return color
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

  return <GradientBackground {...rest} colors={colors} locations={stops} />
}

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
