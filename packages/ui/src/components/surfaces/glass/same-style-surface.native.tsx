import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { getVariableValue } from '../../../styling/createVariable'
import { styled } from '../../../styling/styled'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { useHighContrast } from '../../../styling/theme/useHighContrast'
import { View } from '../../../styling/types/native-view'
import type { RefProp } from '../../../runtime/refs/compose-refs'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useContext } from 'react'
import {
  StyleSheet,
  processColor,
  type ColorValue,
  View as NativeView,
  type ViewProps,
} from '../../../styling/ports/native-host'
import {
  defaultTint,
  hasGlassAction,
  isGlassEnabled,
  withPressFeedback,
} from './material'
import { warnIfOpaqueGlassTint } from './warn-if-opaque-glass-tint'
import { BlurTargetContext } from './same-style-backdrop.native'
import { useReduceTransparency } from '../../../hooks/material-transparency.native'
import { materialFrame } from './material-frame.native'
import { materialARGB, useMaterialColor } from '../../../hooks/native-appearance'
import { loadStyleEffects } from './same-style-effects.native'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import type { GlassProps } from './glass.types'

const BlurFrame = materialFrame(
  function Blur({ materialColor, blurOverlay, children, ...props }) {
    const tint = useMaterialColor(blurOverlay)
    const scheme = useThemeScheme()
    const high = useHighContrast()
    const { BlurView } = loadStyleEffects()
    if (!BlurView) return null
    return (
      <BlurView
        {...props}
        {...(blurOverlay != null && {
          overlayColor: materialARGB(materialTint(tint, scheme ?? 'light', high)),
        })}
      >
        {materialColor != null && <FallbackTint backgroundColor={materialColor} />}
        {children}
      </BlurView>
    )
  },
  ['tint', 'intensity', 'materialColor', 'blurOverlay', 'blurTarget', 'blurMethod'],
  true
)
export const SolidFrame: ReturnType<typeof materialFrame> = materialFrame(function Solid(
  props
) {
  return <NativeView {...props} />
}, [])
function materialTint(
  tint: ColorValue | { dynamic: Record<string, ColorValue> } | undefined,
  scheme: 'light' | 'dark',
  high: boolean
): ColorValue | undefined {
  let color: ColorValue | undefined
  // An effect's content view can acquire a different colour appearance from its themed host.
  if (tint && typeof tint === 'object' && 'dynamic' in tint) {
    const contrast = scheme === 'dark' ? 'highContrastDark' : 'highContrastLight'
    color = (high ? tint.dynamic[contrast] : undefined) ?? tint.dynamic[scheme]
  } else {
    color = tint
  }
  if (!high) return color
  // Preserve the hue while halving the light transmitted through a translucent tint.
  const value = processColor(color)
  if (typeof value !== 'number') return color
  const alpha = value >>> 24
  if (alpha === 0 || alpha === 255) return color
  return `rgba(${(value >>> 16) & 255},${(value >>> 8) & 255},${value & 255},${(255 + alpha) / 510})`
}

const FallbackTint = styled(
  function Tint({ style }: ViewProps) {
    const scheme = useThemeScheme() ?? 'light'
    const high = useHighContrast()
    const color = StyleSheet.flatten(style)?.backgroundColor
    return (
      <View
        position="absolute"
        inset={0}
        pointerEvents="none"
        style={{ backgroundColor: materialTint(color, scheme, high) }}
      />
    )
  },
  { displayName: 'FallbackTint' }
)
const blurIntensity = { regular: 80, clear: 50 } as const

export function FallbackGlass(props: Parameters<typeof FallbackGlassContent>[0]) {
  if (!useDrawnControl('Glass', 'FallbackGlass')) return null
  return <FallbackGlassContent {...props} />
}

function FallbackGlassContent({
  glassStyle = 'regular',
  tint,
  opaqueTint,
  interactive,
  surface,
  materialAppearance,
  children,
  ref,
  ...rest
}: GlassProps & RefProp<ThestralUIElement>) {
  const reduce = useReduceTransparency()
  const high = useHighContrast()
  const theme = useTheme()
  if (process.env.NODE_ENV !== 'production' && tint != null)
    warnIfOpaqueGlassTint(
      tint,
      theme[tint]?.val ?? getVariableValue(tint, 'color'),
      opaqueTint
    )
  const inheritedScheme = useThemeScheme()
  const scheme = materialAppearance ?? inheritedScheme
  const isAndroid = getNativeCapabilities().platform === 'android'
  const target = useContext(BlurTargetContext)
  const outline = high
    ? ({
        borderWidth: 1,
        borderColor: theme['outline-color'] ? 'outline-color' : 'color',
      } as const)
    : undefined
  const responds = interactive && hasGlassAction(rest, children) && isGlassEnabled(rest)
  const solid = surface ?? (isAndroid && theme.surface ? 'surface' : 'background')
  // Keep one content host for the lifetime of the backdrop. A null target
  // means the provider is mounted but the sampling view isn't attached yet.
  if ((!isAndroid || target !== undefined) && loadStyleEffects().BlurView) {
    const opaque = reduce || (isAndroid && !target)
    const baseTint =
      scheme === 'dark' && glassStyle === 'regular'
        ? defaultTint.regularDark
        : defaultTint[glassStyle]
    const overlay = isAndroid ? undefined : (tint ?? baseTint)
    return (
      <BlurFrame
        ref={ref}
        {...outline}
        {...withPressFeedback(rest, responds)}
        {...(isAndroid && {
          blurOverlay: opaque ? undefined : tint,
          blurTarget: opaque ? undefined : (target ?? undefined),
          blurMethod: opaque ? 'none' : 'dimezisBlurViewSdk31Plus',
        })}
        tint={
          scheme === 'dark'
            ? 'systemUltraThinMaterialDark'
            : 'systemUltraThinMaterialLight'
        }
        intensity={opaque ? 0 : blurIntensity[glassStyle]}
        materialColor={opaque ? solid : overlay}
      >
        {children}
      </BlurFrame>
    )
  }

  return (
    <SolidFrame
      ref={ref}
      {...outline}
      {...withPressFeedback(rest, responds)}
      backgroundColor={solid}
    >
      {children}
    </SolidFrame>
  )
}
