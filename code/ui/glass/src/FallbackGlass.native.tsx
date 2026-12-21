import {
  getVariableValue,
  styled,
  useTheme,
  useThemeScheme,
  useHighContrast,
  View,
} from '@thestralui/core'
import type { RefProp, ThestralUIElement } from '@thestralui/core'
import { useContext, useSyncExternalStore } from 'react'
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  processColor,
  type ColorValue,
  View as NativeView,
  type ViewProps,
} from 'react-native'
import {
  defaultTint,
  hasGlassAction,
  isGlassEnabled,
  withPressFeedback,
} from './material'
import { warnIfOpaqueGlassTint } from './warnIfOpaqueGlassTint'
import { BlurTargetContext } from './GlassBackdrop.native'
import { observeMaterialTransparency } from './materialTransparency.native'
import { materialFrame } from './materialFrame.native'
import { loadGlassModules } from './nativeModules'
import type { GlassProps } from './types'

const { BlurView } = loadGlassModules()
const BlurFrame =
  BlurView &&
  materialFrame(
    function Blur({ materialColor, children, ...props }) {
      return (
        <BlurView {...props}>
          {materialColor != null && <FallbackTint backgroundColor={materialColor} />}
          {children}
        </BlurView>
      )
    },
    ['tint', 'intensity', 'materialColor', 'blurTarget', 'blurMethod'],
    true
  )
export const SolidFrame = materialFrame(NativeView, [])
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

// one Reduce Transparency subscription shared by every Glass
let reduced = false
let stopTransparency: (() => void) | undefined
const listeners = new Set<() => void>()

function setReduced(value: boolean) {
  if (value === reduced) return
  reduced = value
  listeners.forEach((listener) => listener())
}

function observeTransparency() {
  let active = true
  let changed = false
  const subscription = AccessibilityInfo.addEventListener?.(
    'reduceTransparencyChanged',
    (value) => {
      changed = true
      if (active) setReduced(value)
    }
  )
  AccessibilityInfo.isReduceTransparencyEnabled?.().then(
    (value) => active && !changed && setReduced(value),
    () => {}
  )
  return () => {
    active = false
    subscription?.remove()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    stopTransparency = observeMaterialTransparency(setReduced) ?? observeTransparency()
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      stopTransparency?.()
      stopTransparency = undefined
    }
  }
}

const useReduceTransparency = () =>
  useSyncExternalStore(
    subscribe,
    () => reduced,
    () => reduced
  )

export function FallbackGlass({
  glassStyle = 'regular',
  tint,
  opaqueTint,
  interactive,
  surface,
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
  const scheme = useThemeScheme()
  const isAndroid = Platform.OS === 'android'
  const target = useContext(BlurTargetContext)
  const outline = high
    ? ({
        borderWidth: 1,
        borderColor: theme['outline-color'] ? 'outline-color' : 'color',
      } as const)
    : undefined
  const responds = interactive && hasGlassAction(rest, children) && isGlassEnabled(rest)
  if (BlurFrame && !reduce && (!isAndroid || target)) {
    const overlay = tint ?? (isAndroid ? 'background/68' : defaultTint[glassStyle])
    return (
      <BlurFrame
        ref={ref}
        {...outline}
        {...withPressFeedback(rest, responds)}
        {...(isAndroid && { blurTarget: target, blurMethod: 'dimezisBlurViewSdk31Plus' })}
        tint={
          isAndroid && scheme === 'dark'
            ? 'systemUltraThinMaterialDark'
            : 'systemUltraThinMaterialLight'
        }
        intensity={blurIntensity[glassStyle]}
        materialColor={overlay}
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
      backgroundColor={surface ?? (isAndroid && theme.surface ? 'surface' : 'background')}
    >
      {children}
    </SolidFrame>
  )
}
