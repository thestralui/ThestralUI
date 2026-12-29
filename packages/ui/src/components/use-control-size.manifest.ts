import type { SkinManifest } from './registry-manifest'

export const manifest = {
  id: 'useControlSize',
  source: '../styling/media/use-control-size.ts',
  type: 'registry:hook',
  description:
    'Resolve the active responsive control size for icon and text measurements.',
} satisfies SkinManifest
