import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Switch',
  source: './switch.skin.tsx',
  description:
    'v2-look Switch: token-based frame and thumb sizing with theme background and focus styling, over the unstyled @thestralui/ui Switch behavior.',
  categories: ['form'],
  tokens: [
    'background',
    'border-color',
    'border-color-disabled',
    'color',
    'outline-color',
  ],
  // The native off-state track uses the original color-4/color-5 palette steps.
  genericsOnly: false,
  themes: ['Switch', 'SwitchThumb'],
} satisfies SkinManifest
