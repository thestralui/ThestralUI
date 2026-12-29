'use client'

import { supportsGradientColor } from '../../../runtime/ports/gradient-color'
import { androidMediaSize } from '../../../styling/androidMediaSize'
import type { ColorTokens, GetProps, ThemeTokens } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getConfig, getTokens } from '../../../styling/config'
import { getVariableValue } from '../../../styling/createVariable'
import { isWeb } from '../../../runtime/environment'
import { normalizeColor } from '../../../../../core/src/style/to-css/normalizeColor'
import { Slottable } from '../../../styling/Slot'
import { styled } from '../../../styling/styled'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { YStack } from '../../layout/stack'
import { normalizeCSSColor } from '../../../../../core/src/color/normalize'
import type { ViewStyle } from '../../../styling/types/native'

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

// normalizeColor deliberately passes unknown strings through. A gradient
// needs a paintable stop, including when a theme token resolves to a string.
function isGradientColor(color: unknown) {
  if (typeof color !== 'string' || !color.trim()) return false
  if (!isWeb) {
    // The native adapter translates slash-alpha rgb/hsl to RN notation.
    // Native normalization also accepts a function embedded in other text.
    if (color.includes('(') && !/^(?:rgba?|hsla?|hwb)\([^()]+\)$/.test(color))
      return false
    const normalized = normalizeColor(color)
    return typeof normalized === 'string' && normalizeCSSColor(normalized) != null
  }

  const supported = supportsGradientColor(color)
  if (supported != null) return supported
  const value = color.trim().toLowerCase()
  // SSR has no browser parser. Preserve CSS functions and system colors that
  // can only be evaluated against the consumer's document.
  return (
    normalizeCSSColor(value) != null ||
    /^(?:currentcolor|accentcolor(?:text)?|activetext|button(?:border|face|text)|canvas(?:text)?|field(?:text)?|graytext|highlight(?:text)?|linktext|mark(?:text)?|selecteditem(?:text)?|visitedtext)$/.test(
      value
    ) ||
    /^(?:var|env|color|color-mix|light-dark|rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(.+\)$/.test(
      value
    )
  )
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
    if (colors.some((color) => !isGradientColor(color))) {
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
