import type { SkinManifest } from '../../registry-manifest'

export const manifest = {
  id: 'Toast',
  source: './toast.skin.tsx',
  description:
    'v2-look Toast (v2 composable API): card background/border/radius/padding/shadow/focus outline, styled title/description text, rounded close button, action/cancel buttons, and the styled parts used by the default Toast.List renderer, over the unstyled @thestralui/toast behavior (state engine, stacking, drag-to-dismiss, timers).',
  categories: ['feedback'],
  tokens: [
    'background',
    'background-hover',
    'background-press',
    'border-color',
    'color',
    'color-8',
    'color-9',
    'color-10',
    'color-11',
  ],
  native: [
    'requires a Portal provider at the app root for the toast viewport to mount above content',
  ],
  // grandfathered: the toast card/buttons use palette steps color-8..color-11
  // for their layered light/dark surface look.
  genericsOnly: false,
} satisfies SkinManifest
