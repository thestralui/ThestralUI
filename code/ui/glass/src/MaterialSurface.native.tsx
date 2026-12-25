import { View, useThemeScheme } from '@thestralui/core'
import type { RefProp, ThestralUIElement } from '@thestralui/core'
import { controlHost } from '@thestralui/native'
import { StyleSheet } from 'react-native'
import { hasGlassAction, isGlassEnabled, withPressFeedback } from './material'
import { materialFrame } from './materialFrame.native'
import { useReduceTransparency } from './materialTransparency.native'
import { materialARGB, useMaterialColor } from './nativeAppearance'
import { warnIfOpaqueGlassTint } from './warnIfOpaqueGlassTint'
import { loadGlassModules } from './nativeModules'
import type { GlassProps } from './types'

const Surface = loadGlassModules().GlassView
const MaterialFrame = materialFrame(
  function MaterialSurface({
    glassEffectStyle,
    materialAppearance,
    materialCorners,
    materialColor,
    solidColor,
    opaqueTint,
    children,
    style,
    ...props
  }) {
    const scheme = useThemeScheme()
    // Only an authored fallback changes the opaque card when transparency is reduced.
    const reduced = useReduceTransparency(solidColor != null)
    const tint = useMaterialColor(materialColor)
    const surface = useMaterialColor(solidColor)
    if (process.env.NODE_ENV !== 'production' && !reduced)
      warnIfOpaqueGlassTint(materialColor, tint, opaqueTint)
    // Yoga owns the foreground. The card underneath it needs room to cast
    // its own elevation shadow outside the bounds of the content.
    return (
      <View {...props} style={style}>
        <Surface
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          materialCorners={materialCorners}
          reduced={reduced}
          tintColor={materialARGB(tint)}
          surfaceColor={materialARGB(surface)}
          elevated={glassEffectStyle !== 'clear'}
          dark={(materialAppearance ?? scheme) === 'dark'}
        />
        {children}
      </View>
    )
  },
  ['glassEffectStyle', 'materialAppearance', 'materialColor', 'solidColor', 'opaqueTint'],
  false,
  false,
  'visible',
  true
)

export function MaterialSurface({
  glassStyle = 'regular',
  tint,
  opaqueTint,
  surface,
  interactive,
  children,
  ref,
  ...rest
}: GlassProps & RefProp<ThestralUIElement>) {
  // The foreground and its press target belong to the native card.
  if (!controlHost('Glass')) return null
  const responds = interactive && hasGlassAction(rest, children) && isGlassEnabled(rest)
  return (
    <MaterialFrame
      ref={ref}
      {...withPressFeedback(rest, responds)}
      glassEffectStyle={glassStyle}
      materialColor={tint}
      solidColor={surface}
      opaqueTint={opaqueTint}
    >
      {children}
    </MaterialFrame>
  )
}
