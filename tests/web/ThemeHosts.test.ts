import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const hosts: typeof import('./ThemeHostsBrowser')
const load = browserCase('./ThemeHostsBrowser.tsx', 'hosts')
async function show(page: Page, mode: string) {
  await load(page)
  await page.evaluate((m) => hosts.show(m), mode)
}
test('the registered configuration supplies styles without an explicit config', async ({
  page,
}) => {
  await show(page, 'implicit')
  await expect(page.locator('#raw')).toHaveCSS('background-color', 'rgb(252, 250, 248)')
})
test('the active scheme reaches browser form controls', async ({ page }) => {
  await show(page, 'scheme')
  await expect(page.locator('#editor')).toHaveCSS('color-scheme', 'dark')
})
test('disabling the document class keeps local variables', async ({ page }) => {
  await show(page, 'local')
  await expect(page.locator('body')).not.toHaveClass(/t_dark/)
  await expect(page.locator('#raw')).toHaveCSS('background-color', 'rgb(4, 17, 35)')
})
test('a named palette can apply directly to html', async ({ page }) => {
  await show(page, 'html')
  const html = page.locator('html')
  await expect(html).toHaveClass(/t_archive/)
  await html.evaluate((e) => {
    e.style.background = 'var(--background)'
  })
  await expect(html).toHaveCSS('background-color', 'rgb(171, 34, 68)')
})
test('theme classes belong to the provider document', async ({ page }) => {
  await show(page, 'iframe')
  await expect(page.frameLocator('iframe').locator('html')).toHaveClass(/t_dark/)
  await expect(page.locator('html')).not.toHaveClass(/t_dark/)
})
test('each root releases its own document class claim', async ({ page }) => {
  await show(page, 'owners')
  await expect(page.locator('body')).toHaveClass(/t_dark/)
})
test('switching to subtree ownership keeps an uncontrolled input mounted', async ({
  page,
}) => {
  await show(page, 'toggle')
  await expect(page.locator('#editor')).toHaveValue('Updated')
})
test('each configuration supplies its own stylesheet and default font', async ({
  page,
}) => {
  await show(page, 'multiple')
  await expect(page.locator('#second')).toHaveCSS('background-color', 'rgb(51, 153, 51)')
  await expect(page.locator('.font_heading #second')).toHaveCount(1)
})
test('custom classes and direct semantic children survive theming', async ({ page }) => {
  await show(page, 'markup')
  await expect(page.locator('.site-root .night')).toHaveCount(1)
  await expect(page.getByRole('group', { name: 'Departure time' })).toHaveCount(1)
  await expect(page.locator('details > summary')).toHaveCount(1)
  await page.locator('details > summary').click()
  await expect(page.locator('details')).toHaveAttribute('open', '')
})
test('containment has a box and a shallow host restores its parent palette', async ({
  page,
}) => {
  await show(page, 'markup')
  expect(
    await page
      .locator('#box')
      .evaluate((e) =>
        [e, e.parentElement!].some(
          (n) =>
            getComputedStyle(n).contain === 'strict' &&
            getComputedStyle(n).display !== 'contents'
        )
      )
  ).toBe(true)
  await expect(page.locator('#surface')).toHaveCSS('background-color', 'rgb(4, 17, 35)')
  await expect(page.locator('#inner')).toHaveCSS('background-color', 'rgb(252, 250, 248)')
})
test('the nearest scheme and palette take priority over outer scopes and system preferences', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await show(page, 'rules')
  for (const id of ['facet', 'near', 'family', 'pin'])
    await expect(page.locator('#' + id)).toHaveCSS('background-color', 'rgb(0, 128, 128)')
})
test('high contrast and reduced motion apply to consumers and extracted CSS', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ contrast: 'more', reducedMotion: 'reduce' })
  await show(page, 'motion')
  await expect(page.locator('#raw')).toHaveText('#f0ff00')
  await expect(page.locator('#motion')).toHaveCSS('transition-duration', '0s')
  await page.emulateMedia({ contrast: 'no-preference', reducedMotion: 'no-preference' })
  await expect(page.locator('#motion')).toHaveCSS('transition-duration', '2s')
  // Firefox under Playwright never re-evaluates an existing matchMedia list when
  // contrast emulation changes (no change event and a stale `matches`), so there
  // the theme value is read from a fresh mount; other engines check it live.
  const after = browserName === 'firefox' ? await page.context().newPage() : page
  if (after !== page) await show(after, 'motion')
  await expect(after.locator('#raw')).toHaveText('#fcfaf8')
})
test('hover follows the nearest named group including across a portal', async ({
  page,
}) => {
  await show(page, 'facets')
  await page.locator('#outer').hover({ position: { x: 6, y: 6 } })
  await expect(page.locator('#nearby')).toHaveCSS('background-color', 'rgb(0, 128, 128)')
  await expect(page.locator('#remote')).toHaveCSS('background-color', 'rgb(255, 165, 0)')
  await page.locator('#nearby').hover()
  await expect(page.locator('#nearby')).toHaveCSS('background-color', 'rgb(255, 165, 0)')
})
test('pointer policies protect the box with or without generated classes', async ({
  page,
}) => {
  await show(page, 'facets')
  for (const [target, expected] of [
    ['captured', 'contact'],
    ['inline-control', 'inlinebox'],
    ['free', 'free'],
  ]) {
    expect(
      await page.locator('#' + target).evaluate((e) => {
        const box = e.getBoundingClientRect()
        return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          ?.id
      })
    ).toBe(expected)
  }
})
test('an inner input does not give its parent focus styling', async ({ page }) => {
  await show(page, 'facets')
  await page.locator('#field').focus()
  await expect(page.locator('#action')).toHaveCSS('background-color', 'rgb(0, 128, 128)')
})

declare const themeDocument: typeof import('./ThemeDocumentBrowser')
const loadDocument = browserCase('./ThemeDocumentBrowser.tsx', 'themeDocument', {
  development: true,
})
for (const [scheme, background, color] of [
  ['light', 'rgb(252, 250, 248)', 'rgb(18, 52, 86)'],
  ['dark', 'rgb(4, 17, 35)', 'rgb(254, 220, 186)'],
] as const) {
  test(`server media rules paint the ${scheme} document before hydration`, async ({
    page,
  }) => {
    const warnings: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning')
        warnings.push(message.text())
    })
    await page.emulateMedia({ colorScheme: scheme })
    await loadDocument(page)
    await page.evaluate(() => themeDocument.paint())
    await expect(page.locator('.t_light, .t_dark')).toHaveCount(0)
    const content = page.getByRole('main')
    await expect(content).toHaveCSS('background-color', background)
    await expect(content).toHaveCSS('color', color)
    await page.evaluate(() => themeDocument.hydrate())
    expect(
      warnings.filter((text) => /hydrat|did not match|server[ -]render/i.test(text))
    ).toEqual([])
  })
}
