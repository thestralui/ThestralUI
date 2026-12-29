import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Dialog',
  source: './dialog.skin.tsx',
  description:
    'v2-look Dialog: scrim background on the Overlay and background/border/padding/radius/shadow on the Content, over the unstyled @thestralui/ui Dialog behavior (which keeps only positioning + pointer-event bookkeeping).',
  categories: ['overlay'],
  tokens: ['background', 'border-color'],
  native: [
    'requires a Portal provider at the app root for the dialog to mount above content',
  ],
} satisfies SkinManifest
