import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('text lines sweep across the surface and follow live motion preferences', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await setupPage(page, { name: 'SkeletonFixture', type: 'useCase' })
  const indicator = page.getByRole('progressbar', { name: 'Loading article summary' })
  await expect(indicator).toHaveAttribute('aria-busy', 'true')

  const moving = () =>
    indicator.evaluate(async (region) => {
      const positions = () =>
        Array.from(region.querySelectorAll('*'), (node) => node.getBoundingClientRect().x)
      const initial = positions()
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      return positions().some((x, index) => Math.abs(x - initial[index]) > 0.1)
    })
  await expect.poll(moving).toBe(true)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const highlights = () =>
    indicator.evaluate(
      (region) =>
        Array.from(region.querySelectorAll('*')).filter(
          (node) => getComputedStyle(node).position === 'absolute'
        ).length
    )
  await expect.poll(highlights).toBe(0)
  await expect(indicator).toBeVisible()
  expect(await moving()).toBe(false)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(moving).toBe(true)
})
