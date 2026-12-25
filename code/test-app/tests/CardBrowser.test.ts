import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const cards: typeof import('./CardBrowser')
const load = browserCase('./CardBrowser.tsx', 'cards')

test('card sections paint below higher application layers', async ({ page }) => {
  await load(page)
  await page.evaluate(() => cards.render())
  expect(
    await page.evaluate(() =>
      ['header', 'footer'].map((id) => {
        const { x, y, width, height } = document
          .getElementById(id)!
          .getBoundingClientRect()
        return document.elementFromPoint(x + width / 2, y + height / 2)?.id
      })
    )
  ).toEqual(['chrome', 'chrome'])
})
test('keyboard and assistive activation can start, cancel, and drop a card', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => cards.render(true))
  const source = page.getByRole('button', { name: /Station/ })
  const target = page.getByRole('button', { name: /Places/ })
  await expect(source).toBeAttached()
  await page.keyboard.press('Tab')
  await expect(source).toBeFocused()
  await page.keyboard.press('Space')
  await expect(source).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(source).toHaveAttribute('aria-pressed', 'false')
  await source.evaluate((element) => (element as HTMLElement).click())
  await page.keyboard.press('Tab')
  await expect(target).toBeFocused()
  await page.keyboard.press('Enter')
  expect(await page.evaluate(() => cards.events)).toEqual([
    true,
    false,
    true,
    'station',
    false,
  ])
})
