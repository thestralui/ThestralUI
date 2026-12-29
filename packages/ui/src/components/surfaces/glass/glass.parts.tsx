import { useThemeWithState } from '../../../styling/theme/useTheme'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getVariableValue } from '../../../styling/createVariable'
import { styled } from '../../../styling/styled'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { YStack } from '../../layout/stack'
import { useSyncExternalStore } from 'react'
import { clearBlur, regularBlur, glassEffects } from '../../../runtime/ports/effects'
import {
  defaultTint,
  hasGlassAction,
  isGlassEnabled,
  withPressFeedback,
} from './material'
import { warnIfOpaqueGlassTint } from './warn-if-opaque-glass-tint'
import type { GlassComponent, GlassGroupProps, GlassProps } from './glass.types'

const GlassFrame = styled(YStack, {
  displayName: 'Glass',
  overflow: 'hidden',
  borderWidth: 1,
  borderColor: 'color/14',
})
const GlassGroupFrame = styled(YStack, { displayName: 'GlassGroup' })

// Default to opaque until the client can read reduced-transparency preferences.
let effects: ReturnType<typeof glassEffects> | undefined
function useGlassMode() {
  const { subscribe, getMode } = (effects ??= glassEffects())
  return useSyncExternalStore(subscribe, getMode, () => 'solid')
}

const useTintWarning: (
  tint: GlassProps['tint'],
  reason?: string,
  name?: GlassProps['theme']
) => void =
  process.env.NODE_ENV === 'production'
    ? () => {}
    : function useDevelopmentTintWarning(tint, reason, name) {
        const [theme] = useThemeWithState({ name })
        if (tint != null)
          warnIfOpaqueGlassTint(
            tint,
            theme[tint]?.val ?? getVariableValue(tint, 'color'),
            reason
          )
      }

const GlassGroup = createStyledHOC(
  GlassGroupFrame,
  ({ spacing: _spacing, ...rest }: GlassGroupProps, ref) => (
    <GlassGroupFrame ref={ref as any} {...rest} />
  )
)

export const Glass: GlassComponent = withStaticProperties(
  createStyledHOC(
    GlassFrame,
    (
      {
        glassStyle = 'regular',
        materialAppearance: _materialAppearance,
        tint,
        opaqueTint,
        interactive,
        surface = 'background',
        ...rest
      }: GlassProps,
      ref
    ) => {
      useTintWarning(tint, opaqueTint, rest.theme)
      const mode = useGlassMode()
      const scheme = useThemeScheme()
      const fill =
        scheme === 'dark' && glassStyle === 'regular'
          ? defaultTint.regularDark
          : defaultTint[glassStyle]
      const filter =
        glassStyle === 'regular' ? mode : mode === regularBlur ? clearBlur : 'blur(8px)'
      // Tint replaces the default fill. Keep just enough of the regular
      // material above it for text to stay legible over a bright gradient.
      const veil = scheme === 'dark' ? 'rgba(0,0,0,.255)' : 'rgba(255,255,255,.135)'
      const tintedContent =
        mode !== 'solid' &&
        glassStyle === 'regular' &&
        tint != null &&
        !opaqueTint &&
        rest.children != null
      return (
        <GlassFrame
          ref={ref as any}
          {...(tintedContent && { backgroundImage: `linear-gradient(${veil}, ${veil})` })}
          {...withPressFeedback(
            rest,
            interactive && isGlassEnabled(rest) && hasGlassAction(rest, rest.children)
          )}
          backgroundColor={mode === 'solid' ? surface : (tint ?? fill)}
          backdropFilter={mode === 'solid' ? undefined : filter}
        />
      )
    },
    // Pass the local theme through to both the warning and the surface.
    // The default HOC would move it to the host after the warning ran.
    { disableTheme: true }
  ),
  { Group: GlassGroup }
)
