import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Label',
  source: './label.skin.tsx',
  description:
    'v2-look Label: theme text color + press color feedback, over the unstyled @thestralui/ui Label behavior (label element, flex alignment, selection/cursor resets, the size-derived font mechanism, and the htmlFor/aria wiring).',
  categories: ['form'],
  tokens: ['color', 'color-press'],
} satisfies SkinManifest
