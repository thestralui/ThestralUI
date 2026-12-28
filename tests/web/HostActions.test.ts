import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const actions: typeof import('./HostActionsBrowser')
const load = browserCase('./HostActionsBrowser.tsx', 'actions')
test.beforeEach(async ({ page }) => {
  await load(page)
})

test('JSX hosts receive layout callbacks from the browser observer', async ({ page }) => {
  await page.evaluate(() => actions.layout())
  await expect.poll(() => page.evaluate(() => actions.log)).toContain('layout')
})

test.describe('synthetic browser actions', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => actions.presses())
  })
  for (const [id, key, action] of [
    ['link', 'Enter', 'link'],
    ['group', 'Enter', 'group'],
    ['named', 'Enter', 'named'],
    ['slot', 'Enter', 'slot'],
    ['checkbox', 'Space', 'checkbox'],
    ['radio', 'Space', 'radio'],
    ['switch', 'Space', 'switch'],
    ['only', 'Enter', 'hold'],
  ]) {
    test(`${id} is reachable and activates once`, async ({ page }) => {
      const target = page.locator('#' + id)
      await expect(target).toHaveJSProperty('tabIndex', 0)
      await target.press(key)
      expect(await page.evaluate(() => actions.log)).toEqual([action])
    })
  }

  test('holding Space keeps press feedback until release without repeating', async ({
    page,
  }) => {
    const target = page.locator('#key')
    await target.focus()
    await page.keyboard.down('Space')
    await page.keyboard.down('Space')
    await expect(target).toHaveCSS('opacity', '0.72')
    await page.keyboard.up('Space')
    expect(await page.evaluate(() => actions.log)).toEqual(['down', 'activate', 'up'])
    await expect(target).toHaveCSS('opacity', '1')
  })

  test('editable hosts keep text editing keys', async ({ page }) => {
    const editor = page.locator('#editor')
    await editor.focus()
    await editor.evaluate((element) => {
      const selection = window.getSelection()!
      selection.selectAllChildren(element)
      selection.collapseToEnd()
    })
    await editor.press('Space')
    await page.keyboard.insertText('trip')
    expect(await editor.innerText()).toBe('Edit trip')
    await editor.press('Enter')
    await page.keyboard.insertText('Next')
    expect(await editor.innerText()).toBe('Edit trip\nNext')
    expect(await page.evaluate(() => actions.log)).toEqual([])
  })
})

test('native child controls and portaled actions own their clicks', async ({ page }) => {
  await page.evaluate(() => actions.nested())
  await page.locator('#action').click()
  await page.locator('#portal').click()
  expect(await page.evaluate(() => actions.log)).toEqual(['action', 'portal'])
})
