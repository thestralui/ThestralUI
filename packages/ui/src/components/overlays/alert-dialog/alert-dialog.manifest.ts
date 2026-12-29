import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'AlertDialog',
  source: './alert-dialog.skin.tsx',
  description:
    'v2-look AlertDialog: scrim background on the Overlay and background/border/padding/radius/shadow on the Content, over the unstyled @thestralui/ui AlertDialog behavior.',
  categories: ['overlay'],
  tokens: ['background', 'border-color'],
  native: [
    'requires a Portal provider at the app root for the alert dialog to mount above content',
  ],
} satisfies SkinManifest
