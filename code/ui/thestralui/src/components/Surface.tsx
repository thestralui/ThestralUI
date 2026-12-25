'use client'

// Surface — a copied panel / well / toolbar fixture, not a framework component.
// It is a YStack + the composable chrome/interaction facets + a `level` prop that
// shifts the subtree through the relative level themes. Nothing is on by default: a bare
// <Surface /> renders no chrome and no interaction styling; every facet is opt-in
// at the use site:
//
//   <Surface level={2} filled outlined rounded interactive />
//
// `level` sets a relative level theme (a theme boundary can only be created by the
// prop, not by a variant), and because the facets read generics and the surface
// theme re-binds those generics, facets are level-aware with zero cooperation.
// Component skins do NOT extend Surface — they get their similarity by styling
// against the same generics. Fork the copy for CardSurface vs ListSurface and
// nothing in the framework cares.
//
// Generics-only: never references the color scale (colorN) directly, so it
// restyles under any re-bound level. Single definition; the registry item is
// generated from this file.
import { CardFrame } from '@thestralui/card'
import {
  getSurfaceCardProps,
  getSurfaceFill,
  type SurfaceCardProps,
} from '@thestralui/card/surface'
import {
  type GetProps,
  type GetRef,
  getConfig,
  getSetting,
  styled,
  Theme,
  useHighContrast,
} from '@thestralui/core'
import { BodyTextProvider } from '@thestralui/text/internal-runtime'
import { YStack } from '@thestralui/stacks'
import { forwardRef } from 'react'

import { elevated, filled, interactive, outlined, rounded } from './facets'

export const SurfaceFrame = styled(YStack, {
  displayName: 'Surface',

  variants: {
    filled,
    outlined,
    elevated,
    roundedFacet: rounded,
    interactive,
  } as const,
}).resolve((props) =>
  props.filled && props.interactive
    ? {
        backgroundColor:
          getSetting('styleValueSyntax') === 'object'
            ? { hover: 'background-hover', press: 'background-press' }
            : 'hover:background-hover press:background-press',
      }
    : undefined
)

export type SurfaceProps = Omit<
  GetProps<typeof SurfaceFrame>,
  'roundedFacet' | 'rounded'
> & {
  /** shift the subtree to a relative theme level. */
  level?: 1 | 2 | 3 | 4
  /** add the default component radius without depending on config shorthands. */
  rounded?: boolean
  /** Use platform styling for a filled mobile panel. Rounded panels use the card shape. */
  native?: SurfaceCardProps['native']
}

export const Surface = forwardRef<GetRef<typeof SurfaceFrame>, SurfaceProps>(
  function Surface({ level, rounded, native, ...props }, ref) {
    const highContrast = useHighContrast()
    if (props.passThrough) return props.children
    const shorthands: Readonly<Record<string, string>> = getConfig().shorthands
    const fill = getSurfaceFill({ ...props, native, rounded })
    const card = native && getSurfaceCardProps({ ...props, native, rounded })
    const frame = card ? (
      <CardFrame {...card} ref={ref} />
    ) : (
      <SurfaceFrame
        ref={ref}
        roundedFacet={rounded}
        // Keep the Material fill and its body together for native pixel alignment.
        {...(fill && { backgroundColor: fill, collapsable: false })}
        {...props}
        // The contrast theme supplies the resting outline. Retain that ink
        // during interaction unless the caller supplied a different border.
        {...(highContrast &&
          props.outlined &&
          props.interactive &&
          props.borderColor == null &&
          !Object.keys(props).some((key) => shorthands[key] === 'borderColor') && {
            borderColor:
              getSetting('styleValueSyntax') === 'object'
                ? { hover: 'border-color', press: 'border-color' }
                : 'hover:border-color press:border-color',
          })}
      />
    )
    const raised = level && level !== 1 ? (`level${level}` as const) : undefined
    return (
      <Theme name={raised} passThrough={!raised}>
        {fill ? (
          <BodyTextProvider surface passThrough={!!raised}>
            {frame}
          </BodyTextProvider>
        ) : (
          frame
        )}
      </Theme>
    )
  }
)
