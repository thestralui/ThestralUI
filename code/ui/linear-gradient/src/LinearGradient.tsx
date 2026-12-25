import { androidMediaSize } from '@thestralui/web/internal-runtime'
import type { ColorTokens, GetProps, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  getConfig,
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
import { isKnownColorName } from '@thestralui/normalize-css-color'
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
          corners={isWeb ? undefined : gradientCorners(stackProps)}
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

// Native views cannot inherit the frame's corners. Keep the radius inputs
// on a private clipping layer so the brush stays rounded without clipping
// a sibling's focus ring. A square fill needs no additional native view.
function gradientCorners(frame: GetProps<typeof LinearGradientFrame>) {
  const aliases: Readonly<Record<string, string>> = getConfig().shorthands
  let corners: Record<string, unknown> | undefined
  const sources: unknown[] = [frame, frame.style]
  for (const source of sources.flat(Infinity)) {
    if (!source || typeof source !== 'object') continue
    for (const prop of Object.keys(source)) {
      const key = Object.hasOwn(aliases, prop) ? aliases[prop] : prop
      if (key.startsWith('border') && key.endsWith('Radius')) {
        corners ??= {}
        corners[key] = Reflect.get(source, prop)
      }
    }
  }
  return corners
}

function GradientPaint({
  corners,
  colors: colorsProp,
  locations,
  ...rest
}: Omit<React.ComponentProps<typeof GradientBackground>, 'colors'> & {
  corners?: Record<string, unknown>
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
      colors.some((color) => {
        if (!normalizeColor(color)) return true
        // normalizeColor preserves unknown strings. Check names separately
        // without treating CSS variables and color functions as token names.
        if (typeof color !== 'string' || !/^[a-z][a-z0-9-]*$/i.test(color)) return false
        if (isWeb && typeof CSS !== 'undefined' && CSS.supports)
          return !CSS.supports('color', color)
        const name = color.toLowerCase()
        return !(isWeb && name === 'currentcolor') && !isKnownColorName(name)
      })
    ) {
      console.error(
        `LinearGradient: "colors" prop contains invalid color tokens: ${colors} fallback to default colors: ["#000", "#fff"]`
      )
      colors = ['#000', '#fff']
      stops = undefined
    }
  }

  const paint = <GradientBackground {...rest} colors={colors} locations={stops} />
  return corners ? (
    <YStack {...corners} pointerEvents="none" overflow="hidden" style={gradientStyle}>
      {paint}
    </YStack>
  ) : (
    paint
  )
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
