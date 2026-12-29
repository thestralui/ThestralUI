import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Button',
  source: './button.skin.tsx',
  description:
    'Button with named sizes, circular, outlined, quiet and soft styles, plus leading and trailing icons.',
  categories: ['form', 'buttons'],
  tokens: [
    'background',
    'background-hover',
    'background-press',
    'border-color',
    'border-color-disabled',
    'border-color-hover',
    'outline-color',
    'placeholder-color',
    'color',
  ],
} satisfies SkinManifest
