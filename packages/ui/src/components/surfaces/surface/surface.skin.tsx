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
import { CardFrame } from '../card'
import {
  getSurfaceCardProps,
  getSurfaceFill,
  type SurfaceCardProps,
} from '../card/surface'
import { type GetProps } from '../../../styling/types/types'
import { type GetRef } from '../../../styling/types/GetRef'
import { getSetting } from '../../../styling/config'
import { Slot } from '../../../styling/Slot'
import { styled } from '../../../styling/styled'
import { Theme } from '../../../styling/theme/Theme'
import { useHighContrast } from '../../../styling/theme/useHighContrast'
import { BodyTextProvider } from '../../typography/text/body-text-provider'
import { YStack } from '../../layout/stack'
import { forwardRef, cloneElement, isValidElement, type ReactNode } from 'react'

import { elevated, filled, interactive, outlined, rounded } from './facets.skin'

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

// A hostless frame resolves both flags with the normal condition engine.
// Its two unitless fields encode only 0 or 1, independent of theme colors.
// Discard that style and pass the selected booleans to the visible frame.
const SurfaceConditions = styled(
  YStack,
  {
    variants: {
      filled: { true: { opacity: 1 }, false: { opacity: 0 } },
      interactive: { true: { zIndex: 1 }, false: { zIndex: 0 } },
    } as const,
  },
  { acceptsClassName: false }
)

function ResolvedSurface({
  style,
  children,
  ...events
}: {
  style?: { opacity?: number; zIndex?: number }
  children?: ReactNode
}) {
  if (!isValidElement<GetProps<typeof SurfaceFrame>>(children)) return null
  return (
    <Slot {...events}>
      {cloneElement(children, {
        filled: style?.opacity === 1,
        interactive: style?.zIndex === 1,
      })}
    </Slot>
  )
}

export const Surface = forwardRef<GetRef<typeof SurfaceFrame>, SurfaceProps>(
  function Surface({ level, rounded, native, ...props }, ref) {
    const highContrast = useHighContrast()
    if (props.passThrough) return props.children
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
        // Set the contrast default before caller styles so border shorthands
        // participate in normal style precedence.
        {...(highContrast &&
          props.outlined &&
          props.interactive && {
            interactive: props.interactive,
            borderColor:
              getSetting('styleValueSyntax') === 'object'
                ? { hover: 'border-color', press: 'border-color' }
                : 'hover:border-color press:border-color',
          })}
        {...props}
      />
    )
    const painted =
      !card &&
      props.filled &&
      props.interactive &&
      (typeof props.filled !== 'boolean' || typeof props.interactive !== 'boolean') ? (
        <SurfaceConditions
          filled={props.filled}
          interactive={props.interactive}
          forceStyle={props.forceStyle}
          render={<ResolvedSurface />}
        >
          {frame}
        </SurfaceConditions>
      ) : (
        frame
      )
    const raised = level && level !== 1 ? (`level${level}` as const) : undefined
    return (
      <Theme name={raised} passThrough={!raised}>
        {fill ? (
          <BodyTextProvider surface passThrough={!!raised}>
            {painted}
          </BodyTextProvider>
        ) : (
          painted
        )}
      </Theme>
    )
  }
)
