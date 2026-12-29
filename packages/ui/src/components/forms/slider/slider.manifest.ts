import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Slider',
  source: './slider.skin.tsx',
  description:
    'v2-look Slider: track color + radius, active-range fill color + radius, and thumb border/background/hover/press/focus color styling, over the unstyled @thestralui/ui Slider behavior (which keeps fill/clip/positioning + the thumb size mechanism).',
  categories: ['form'],
  tokens: [
    'background',
    'background-hover',
    'background-press',
    'color',
    'border-color',
    'border-color-disabled',
    'border-color-hover',
    'border-color-press',
    'outline-color',
    'placeholder-color',
  ],
} satisfies SkinManifest
