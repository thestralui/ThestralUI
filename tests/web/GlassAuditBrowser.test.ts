import { expect, test, type Page } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const glass: typeof import('./GlassAuditBrowser')
const load = browserCase('./GlassAuditBrowser.tsx', 'glass')
const loadDevelopment = browserCase('./GlassAuditBrowser.tsx', 'glass', {
  development: true,
})
const render = async (page: Page, mode: Parameters<typeof glass.render>[0]) => {
  await load(page)
  await page.evaluate((mode) => glass.render(mode), mode)
}
const open = async (page: Page, mode: 'menu' | 'theme' = 'menu') => {
  await render(page, mode)
  await page.getByRole('button', { name: 'Actions' }).click()
  await expect(page.getByRole('menu')).toBeVisible()
}

test('a web glass menu leaves context menu cancellation to its caller', async ({
  page,
}) => {
  await render(page, 'veto')
  await page.getByRole('button', { name: 'Actions' }).click({ button: 'right' })
  expect(await page.evaluate(() => glass.calls)).toEqual(['context'])
  await expect(page.getByRole('menu')).toHaveCount(0)
})
test('a nested glass trigger owns its context click', async ({ page }) => {
  await render(page, 'nested')
  await page.getByRole('button', { name: 'Actions' }).click({ button: 'right' })
  await expect(page.getByText('Rename')).toBeVisible()
  expect(await page.getByText('Outer').count()).toBe(0)
})
test('glass menu and group expose their own accessible names', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('menu')).toHaveAccessibleName('Actions')
  await expect(page.getByRole('group')).toHaveAccessibleName('Options')
})
test('a drawn glass menu opens on its first actionable row', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
  await page.keyboard.press('Escape')
  const menu = page.getByRole('menu')
  await expect(menu).toHaveCount(0)

  // A constrained menu is itself a tab stop unless it opts out.
  await page.addStyleTag({ content: '[role="menu"] { max-height: 80px }' })
  await page.getByRole('button', { name: 'Actions' }).click()
  await expect
    .poll(() => menu.evaluate((el) => el.scrollHeight > el.clientHeight))
    .toBe(true)
  await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
})
test('glass menu arrows skip disabled rows and support Home and End', async ({
  page,
}) => {
  await open(page)
  const row = (name: string) => page.getByRole('menuitem', { name })
  await row('Rename').press('ArrowDown')
  await expect(row('Duplicate')).toBeFocused()
  await page.keyboard.press('End')
  await expect(row('Share')).toBeFocused()
  await page.keyboard.press('Home')
  await expect(row('Rename')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(row('Share')).toBeFocused()
  await page.keyboard.press('Enter')
  expect(await page.evaluate(() => glass.calls)).toEqual(['Share'])
})
test('icon glass buttons draw the selected image without printing their label', async ({
  page,
}) => {
  await render(page, 'icon')
  const button = page.getByRole('button', { name: 'Add note' })
  await expect(button).toBeVisible()
  expect(await button.innerText()).toBe('')
  await expect(button.getByTestId('symbol-plus')).toHaveCSS('width', '22px')
})
test('a glass button theme follows its actions into the portal', async ({ page }) => {
  await open(page, 'theme')
  await expect(page.getByText('Rename')).toHaveCSS('color', 'rgb(227, 235, 243)')
})
test('Glass does not serialize a native material appearance onto the DOM', async ({
  page,
}) => {
  await render(page, 'appearance')
  expect(await page.locator('#surface').getAttribute('materialappearance')).toBeNull()
})
test('glass diagnostics resolve tint from the surface palette', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (msg) => {
    if (msg.text().includes('Glass tint')) warnings.push(msg.text())
  })
  await loadDevelopment(page)
  await page.evaluate(() => glass.render('warning'))
  expect.soft(warnings).toEqual([])
  await page.evaluate(() => glass.render('opaque'))
  await expect.poll(() => warnings.length).toBe(1)
})
