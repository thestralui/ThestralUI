import { View, useThemeScheme } from '@thestralui/core'
import type { RefProp, ThestralUIElement } from '@thestralui/core'
import { controlHost } from '@thestralui/native'
import { StyleSheet } from 'react-native'
import { hasGlassAction, isGlassEnabled, withPressFeedback } from './material'
import { materialFrame } from './materialFrame.native'
import { loadGlassModules } from './nativeModules'
import type { GlassProps } from './types'

const Surface = loadGlassModules().GlassView
const MaterialFrame = materialFrame(
  function MaterialSurface({
    glassEffectStyle,
    materialAppearance,
    children,
    style,
    ...props
  }) {
    const scheme = useThemeScheme()
    // Yoga owns the foreground. The card underneath it needs room to cast
    // its own elevation shadow outside the bounds of the content.
    return (
      <View {...props} style={style}>
        <Surface
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          elevated={glassEffectStyle !== 'clear'}
          dark={(materialAppearance ?? scheme) === 'dark'}
        />
        {children}
      </View>
    )
  },
  ['glassEffectStyle', 'materialAppearance'],
  false,
  false,
  'visible'
)

export function MaterialSurface({
  glassStyle = 'regular',
  tint: _tint,
  opaqueTint: _opaqueTint,
  surface: _surface,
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
    >
      {children}
    </MaterialFrame>
  )
}
