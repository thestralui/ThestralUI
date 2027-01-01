import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('shows initials on image failure and reveals hidden members with the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await setupPage(page, { type: 'useCase', name: 'AvatarGroupCase' })
  const group = page.getByTestId('team')
  await expect(group.getByRole('img', { name: 'Maya Lee' })).toHaveText('ML')
  await expect(group.getByRole('img')).toHaveCount(3)
  await expect(page.getByTestId('crew-more')).toBeDisabled()
  const more = group.getByRole('button', { name: 'Show 2 more members' })
  await expect(more).toHaveText('+2')
  const bounds = await more.boundingBox()
  expect(bounds!.width).toBeCloseTo(bounds!.height, 0)
  const first = await group.getByRole('img').first().boundingBox()
  const second = await group.getByRole('img').nth(1).boundingBox()
  expect(second!.x).toBeLessThan(first!.x + first!.width)
  await more.press('Enter')
  await expect(group.getByRole('img')).toHaveCount(5)
  await expect(group.getByRole('button')).toHaveCount(0)
  await page.getByTestId('members-more').press('Space')
  await expect(page.getByRole('img', { name: 'علي' })).toBeVisible()
  expect(await group.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
})
