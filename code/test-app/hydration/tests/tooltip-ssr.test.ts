import { expect } from '@playwright/test'
import { test } from './fixture'

test('the server-rendered tooltip trigger opens and dismisses after hydration', async ({
  page,
  openServerPage,
}) => {
  const hydrate = await openServerPage('/tooltip')
  const trigger = page.getByRole('button', { name: 'Action 1' })
  const hint = page.getByRole('tooltip')
  await expect(trigger).toBeVisible()
  await expect(hint).toHaveCount(0)
  await hydrate()
  await trigger.hover()
  await expect(hint).toHaveText('Hint 1')
  await expect(hint).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(hint).toHaveCount(0)
})
