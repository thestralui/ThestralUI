import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('hover content leaves the other triggers reachable near the top edge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 400 })
  await setupPage(page, { name: 'TabHoverAnimationCase', type: 'useCase' })
  const trigger = page.getByTestId('tab-tab-a')
  await trigger.hover()
  const content = page.getByTestId('hover-content')
  await expect(content).toHaveCSS('opacity', '1')
  const anchor = await trigger.boundingBox()
  expect((await content.boundingBox())!.y).toBeGreaterThanOrEqual(
    anchor!.y + anchor!.height
  )
  await page.getByTestId('tab-tab-b').hover()
  await expect(
    page.locator('[data-testid="slide-content"][data-tab="Tab B"]')
  ).toBeVisible()
  await expect(page.getByTestId('slide-content')).toHaveCount(1)
  await expect(page.getByTestId('slide-content')).toHaveAttribute('data-tab', 'Tab B')
})
