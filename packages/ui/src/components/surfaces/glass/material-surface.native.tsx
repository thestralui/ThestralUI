import { View } from '../../../styling/types/native-view'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import type { RefProp } from '../../../runtime/refs/compose-refs'
import type { ThestralUIElement } from '../../../styling/types/types'
import { controlHost } from '../../../styling/ports/native-controls'
import { StyleSheet } from '../../../styling/ports/native-host'
import { hasGlassAction, isGlassEnabled, withPressFeedback } from './material'
import { materialFrame } from './material-frame.native'
import { useReduceTransparency } from '../../../hooks/material-transparency.native'
import { materialARGB, useMaterialColor } from '../../../hooks/native-appearance'
import { warnIfOpaqueGlassTint } from './warn-if-opaque-glass-tint'
import { loadGlassModules } from '../../../styling/ports/glass-modules'
import type { GlassProps } from './glass.types'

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
    const Surface = loadGlassModules().GlassView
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
