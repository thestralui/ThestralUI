import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('settles a scroll and keeps arrow keys inside editors', async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'CarouselCase' })
  for (const id of ['drawn', 'system']) {
    const viewport = page.getByTestId('gallery-' + id + '-viewport')
    const caption = page.getByTestId('gallery-' + id + '-caption')
    const editor = page.getByTestId('notes-' + id)
    await editor.fill('Keep the key')
    await editor.press('ArrowRight')
    await expect(caption).toContainText('1 of 3')
    await viewport.press('End')
    await expect(caption).toContainText('3 of 3')
    await viewport.press('Home')
    await expect(caption).toContainText('1 of 3')
    await viewport.hover()
    // Cross the snap midpoint without adding a second page of momentum in WebKit.
    await page.mouse.wheel(await viewport.evaluate((el) => el.clientWidth * 0.6), 0)
    await expect(caption).toContainText('2 of 3')
    await expect(editor.locator('xpath=ancestor::*[@inert][1]')).toHaveCount(1)
    await page.setViewportSize({ width: 320, height: 700 })
    await expect
      .poll(() => viewport.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)))
      .toBe(1)
    await viewport.press('ArrowLeft')
    await expect(caption).toContainText('1 of 3')
  }
})
