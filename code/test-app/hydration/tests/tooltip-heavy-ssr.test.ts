import { expect } from '@playwright/test'
import { test } from './fixture'

test('100 server-rendered triggers retain their identity and open their own tooltip', async ({
  page,
  openServerPage,
}) => {
  const hydrate = await openServerPage('/tooltips')
  const triggers = page.getByRole('button')
  await expect(triggers).toHaveCount(100)
  const originals = await triggers.elementHandles()
  await hydrate()
  expect(
    await page.evaluate((nodes) => nodes.every((node) => node.isConnected), originals)
  ).toBe(true)
  for (const number of [1, 50, 100]) {
    await triggers.nth(number - 1).hover()
    const hint = page.getByRole('tooltip')
    await expect(hint).toHaveCount(1)
    await expect(hint).toHaveText(`Hint ${number}`)
  }
})
