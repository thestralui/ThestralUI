import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Checkbox',
  source: './checkbox.skin.tsx',
  description:
    'v2-look Checkbox: token-based sizing, theme background/border/focus styling, a muted disabled fill with a visible outline, and a centered indicator over the unstyled @thestralui/ui Checkbox behavior.',
  categories: ['form'],
  tokens: [
    'background',
    'background-press',
    'border-color',
    'border-color-disabled',
    'border-color-hover',
    'border-color-press',
    'outline-color',
    'placeholder-color',
  ],
} satisfies SkinManifest
