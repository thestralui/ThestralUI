'use client'

// Facets — the composable Surface chrome + interaction variants, shipped in the
// copied layer beside the skins (registry item `facets`). Imported by Surface and
// any skin that wants them; forkable like every copy. Core contributes only the
// existing variant machinery.
//
// Each facet is a canonical boolean variant that is a pure function of generics +
// conventional variables. Two composition rules keep this from becoming a second
// variant system:
//
//   1. Family ownership. Chrome facets (filled/outlined/elevated/rounded) set
//      static styles only and never touch pseudos. The interaction facet only
//      touches pseudos and never sets static styles. An interaction facet may
//      shift a border color without creating a border. Surface coordinates
//      background feedback with the filled variant since a color alone
//      would otherwise create a fill.
//   2. Generics-only. Facets read theme GENERICS (background, border-color,
//      background-hover, ...) plus the opt-in size policy and literals for shape,
//      never the color scale (colorN) and never
//      custom config variables. That makes them level-aware for free:
//      <Surface level={2} filled interactive> needs no facet cooperation; the
//      level re-bound the generics the facets read.
//
// Nothing is on by default: every facet is opt-in at the use site.

import { getConfig } from '../../../styling/config'
import { isWeb } from '../../../runtime/environment'

// chrome facets — one property family each, static styles only.

export const filled = {
  true: {
    backgroundColor: 'background',
  },
} as const

export const outlined = {
  true: {
    borderWidth: 1,
    borderColor: 'border-color',
  },
} as const

export const elevated = {
  true: {
    shadowColor: 'shadow-color',
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    // Keep the public shadow parameters available for custom variants.
    // Paint only the outline shadow on native, even on transparent panels.
    ...(!isWeb && ({ shadowOpacity: 0, boxShadow: '0 2px 8px shadow-color' } as const)),
  },
} as const

export const rounded = {
  true: {
    borderRadius: '4',
  },
} as const

// interaction facet — pseudos only. state-shifts every family's generic; each is
// inert until the matching chrome facet turns its property family on.

export const interactive = {
  get true() {
    return getConfig().settings.styleValueSyntax === 'object'
      ? ({
          borderColor: {
            hover: 'border-color-hover',
            press: 'border-color-press',
            disabled: 'border-color-disabled',
          },
          scale: { press: 0.97 },
          outlineColor: {
            'focus-visible': 'outline-color',
            disabled: 'border-color-disabled',
          },
          outlineWidth: { 'focus-visible': 2 },
          outlineStyle: { 'focus-visible': 'solid' },
        } as const)
      : ({
          borderColor:
            'hover:border-color-hover press:border-color-press disabled:border-color-disabled',
          scale: 'press:0.97',
          outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
          outlineWidth: 'focus-visible:2px',
          outlineStyle: 'focus-visible:solid',
        } as const)
  },
} as const

// the full facet set, spreadable into a styled() `variants` block.
export const facets = {
  filled,
  outlined,
  elevated,
  rounded,
  interactive,
} as const
