import { afterEach, expect, test, vi } from 'vitest'
import {
  buildCSSRuleSets,
  createFontCSS,
} from '../../packages/thestralui/src/setup/styling/helpers/createDesignSystem'
afterEach(() => vi.unstubAllEnvs())

test('the shared font reads the same configured prefix as the font declarations', () => {
  vi.stubEnv('THESTRALUI_CSS_VARIABLE_PREFIX', 'brand-')
  const fonts = createFontCSS({ body: {} }, () => ['--brand-f-family:serif'])
  expect(buildCSSRuleSets([], fonts, 'body').join('')).toContain('var(--brand-f-family)')
})

test('a font language can include its territory after an underscore', () => {
  const fonts = createFontCSS({ body: {}, body_zh_CN: {} }, () => ['--f-family:serif'])
  expect(buildCSSRuleSets([], fonts, 'body').join('')).toContain(
    '@scope (.t_lang-body-zh_CN)'
  )
})
