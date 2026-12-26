import { useThemeWithState } from '@thestralui/web/internal-runtime'
import {
  createStyledHOC,
  getVariableValue,
  styled,
  useThemeScheme,
  withStaticProperties,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { useSyncExternalStore } from 'react'
import {
  defaultTint,
  hasGlassAction,
  isGlassEnabled,
  withPressFeedback,
} from './material'
import { warnIfOpaqueGlassTint } from './warnIfOpaqueGlassTint'
import type { GlassComponent, GlassGroupProps, GlassProps } from './types'

const GlassFrame = styled(YStack, {
  displayName: 'Glass',
  overflow: 'hidden',
  borderWidth: 1,
  borderColor: 'color/14',
})
const GlassGroupFrame = styled(YStack, { displayName: 'GlassGroup' })

// Two passes preserve backdrop alpha in Firefox with the same total blur variance.
const regularPass = `blur(${24 / Math.SQRT2}px)`
const regularBlur = `${regularPass} ${regularPass} saturate(1.4)`
const clearBlur = 'blur(8px) saturate(1.25)'
const regularQuery = `(backdrop-filter: ${regularBlur}) or (-webkit-backdrop-filter: ${regularBlur})`

const reduceQuery = '(prefers-reduced-transparency: reduce)'
const canMatch = () => typeof window !== 'undefined' && !!window.matchMedia

function subscribe(listener: () => void) {
  if (!canMatch()) return () => {}
  const query = window.matchMedia(reduceQuery)
  query.addEventListener?.('change', listener)
  return () => query.removeEventListener?.('change', listener)
}

function getMode() {
  if (
    (canMatch() && window.matchMedia(reduceQuery).matches) ||
    typeof CSS === 'undefined' ||
    !CSS.supports
  ) {
    return 'solid'
  }
  // Probe the full filter list so a browser that only accepts blur keeps its material.
  if (CSS.supports(regularQuery)) return regularBlur
  return CSS.supports('backdrop-filter', 'blur(1px)') ||
    CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
    ? 'blur(24px)'
    : 'solid'
}

// Default to opaque until the client can read reduced-transparency preferences.
const useGlassMode = () => useSyncExternalStore(subscribe, getMode, () => 'solid')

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
