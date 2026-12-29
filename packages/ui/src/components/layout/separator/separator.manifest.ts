import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Separator',
  source: './separator.skin.tsx',
  description:
    'v2-look Separator: theme line color over the unstyled @thestralui/ui Separator behavior (orientation + layout + the collapsed 1px rule, transparent by default). Supports the vertical variant.',
  categories: ['layout'],
  genericsOnly: false,
  tokens: ['color-10'],
} satisfies SkinManifest
