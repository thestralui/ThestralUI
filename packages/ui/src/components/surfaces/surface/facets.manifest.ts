import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'facets',
  source: './facets.skin.tsx',
  type: 'registry:lib',
  description:
    'Composable Surface facets: filled, outlined, elevated, rounded (chrome, static styles only) and interactive (hover/press/focus pseudos). Canonical boolean variants, pure functions of theme generics + conventional variables, spreadable into any styled() variants block. Nothing on by default.',
  categories: ['layout'],
  tokens: [
    'background',
    'background-hover',
    'background-press',
    'border-color',
    'border-color-disabled',
    'border-color-hover',
    'border-color-press',
    'shadow-color',
    'outline-color',
  ],
} satisfies SkinManifest
