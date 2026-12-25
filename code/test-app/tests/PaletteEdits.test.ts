import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const palette: typeof import('./PaletteEditsBrowser')
const app = './PaletteEditsBrowser.tsx'
const load = browserCase(app, 'palette')
const development = browserCase(app, 'palette', { development: true })
const island = browserCase(app, 'palette', { island: true })
const layered = browserCase(app, 'palette', { layer: 'app' })

test('the theme inspector can inspect incomplete palettes and releases its overlay', async ({
  page,
}) => {
  await development(page)
  await page.evaluate(() => palette.mount('debug'))
  await expect(page.locator('body > div code')).toContainText('dark')
  await expect(page.locator('#status')).toBeVisible()
  await page.evaluate(() => palette.unmount())
  await expect(page.locator('body > div')).toHaveCount(0)
})
test('an island emits live override rules', async ({ page }) => {
  await island(page)
  await page.evaluate(() => palette.mount('island'))
  await expect(page.locator('#status')).toHaveCSS(
    'background-color',
    'rgb(119, 136, 153)'
  )
})
test('palette edits stay in the configured cascade layer', async ({ page }) => {
  await layered(page)
  await page.evaluate(() => {
    palette.mount('archive')
    palette.edit()
  })
  expect(await page.locator('#t_theme_style_archive').textContent()).toContain(
    '@layer app'
  )
})
test('silent edits and independent theme batches preserve stylesheet identity', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => palette.mount('archive'))
  await expect(page.locator('#status')).toHaveCSS('background-color', 'rgb(84, 37, 69)')
  await page.evaluate(() => palette.edit())
  await expect(page.locator('#t_theme_style_silent')).toHaveCount(0)
  for (const selector of ['.t_ab', '.t_bc'])
    expect(
      await page
        .locator('style[id^="t_theme"]')
        .evaluateAll(
          (nodes, needle) => nodes.some((n) => n.textContent?.includes(needle)),
          selector
        )
    ).toBe(true)
  await expect(page.locator('#status')).not.toHaveCSS(
    'background-color',
    'rgb(84, 37, 69)'
  )
})
test('the same values can belong to distinct update classes', async ({ page }) => {
  await load(page)
  expect(await page.evaluate(() => palette.classify())).toEqual(['first', 'second'])
})
test('dotted keys stay distinct and long CSS references use the declared name', async ({
  page,
}) => {
  await load(page)
  const [one, two, height] = await page.evaluate(() => palette.aliases())
  expect(one).not.toBe(two)
  expect(height).toBe(44)
})
test('a rejected CSS rule leaves the identifier available for a valid rule', async ({
  page,
}) => {
  await load(page)
  expect(await page.evaluate(() => palette.reject())).toBe('rgb(1, 2, 3)')
})
test('theme references preserve the target units', async ({ page }) => {
  await load(page)
  await page.evaluate(() => palette.mount('units'))
  await expect(page.locator('#units')).toHaveCSS('padding-top', '2px')
  await expect(page.locator('#units')).toHaveCSS('flex-grow', '20')
})
test('intervening palette changes reset overrides in body portals too', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => palette.mount('portal'))
  for (const control of ['status', 'copy'])
    await expect(page.locator('#' + control)).toHaveCSS(
      'background-color',
      'rgb(17, 17, 17)'
    )
})
test('temporary palette edits release unused rules without losing the active color', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => palette.mount('edits'))
  expect(await page.evaluate(() => palette.updates())).toBeLessThanOrEqual(1)
  await expect(page.locator('#status')).toHaveCSS('background-color', 'rgb(74, 100, 200)')
})
