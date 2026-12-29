import type { SkinManifest } from './registry-manifest'

export const manifest = {
  id: 'compactTarget',
  source: '../../../core/src/geometry/compact-target.ts',
  type: 'registry:lib',
  description: 'Center a compact web control in its minimum pointer target.',
} satisfies SkinManifest
