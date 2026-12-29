import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Tabs',
  source: './tabs.skin.tsx',
  description:
    'v2-look Tabs: token-based trigger sizing with theme background, hover/press/focus styling, and disabled dimming over the unstyled @thestralui/ui Tabs behavior.',
  categories: ['navigation'],
  tokens: [
    'background',
    'background-hover',
    'background-press',
    'border-color-disabled',
    'outline-color',
    'placeholder-color',
  ],
} satisfies SkinManifest
