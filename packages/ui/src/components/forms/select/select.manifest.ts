import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Select',
  source: './select.skin.tsx',
  description:
    'v2-look Select: styled trigger/value/icon, viewport with shadow, items with highlight + check indicator, scroll buttons and separators, over the unstyled @thestralui/ui Select behavior. Adapts to a Sheet on native.',
  categories: ['form', 'overlay'],
  tokens: [
    'background',
    'background-hover',
    'background-press',
    'background-focus',
    'border-color',
    'border-color-disabled',
    'border-color-hover',
    'outline-color',
    'color',
    'placeholder-color',
    'color-10',
  ],
  native: [
    'requires a Portal/Adapt provider at the app root; on native the Select adapts to a Sheet, so the Sheet native peer requirements apply when adaptation is used',
  ],
  // grandfathered: the active-item indicator uses palette step color-10.
  genericsOnly: false,
} satisfies SkinManifest
