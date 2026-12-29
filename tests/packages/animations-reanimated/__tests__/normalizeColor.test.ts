/// <reference path="../../../../packages/integrations/motion/reanimated/src/normalize-colors.d.ts" />
import { expect, test } from 'bun:test'
import nativeColor from '@thestralui/reanimated/normalizeColor.native'
import webColor from '@thestralui/reanimated/normalizeColor'

// An unrecognized animated color is painted immediately instead of interpolated.
test('the web driver accepts the same RGB aliases and alpha forms as native', () => {
  for (const name of ['rgb', 'rgba']) {
    for (const channels of [
      '255 0 0',
      '12, 34, 56',
      '255 0 0 / 0.5',
      '12,34,56,.25',
      '0,0,0 / 0',
      '300 -2 45 / +1.2',
      '1 2 3 / -0.2',
    ]) {
      const color = `${name}(${channels})`
      expect(webColor(color)).toBe(nativeColor(color))
    }
  }
})

test('the web driver preserves HWB alpha, clamping and invalid-color fallback', () => {
  for (const color of [
    'hwb(70 50% 16%)',
    'hwb(10 25% 20% / 0.1)',
    'hwb(0 0% 0%/0)',
    'hwb(-55 75% 80% / .7)',
    'hwb(15,50%,30%/0.92)',
    'hwb(20 20% 25% / 2)',
    'hwb(70, 50%, 16%)',
    'hwb(0 0% 0% / 60%)',
    'rgb(255 0 0 / 50%)',
    'rgba(0 0 0 / invalid)',
    'not-a-color',
    'currentColor',
    'transparent',
    '#fabc',
    '#778899aa',
    'rebeccapurple',
    'hsla(120 50% 50% / 0.5)',
  ]) {
    expect(webColor(color)).toBe(nativeColor(color))
  }
})
