import { test, expect } from '@playwright/test'
import { setupPage } from './test-utils'

test('exit animation holds element during tab switch', async ({ page }) => {
  await setupPage(page, { name: 'TabHoverAnimationCase', type: 'useCase' })
  await page.getByTestId('tab-tab-a').hover()
  const content = page.getByTestId('slide-content')
  await expect(content).toHaveAttribute('data-tab', 'Tab A')
  await expect(content).toHaveCSS('opacity', '1')
  expect(await content.count()).toBe(1)
  const outgoing = await content.evaluateHandle((el) => el)

  const [countAt60] = await Promise.all([
    outgoing.evaluate(
      (slide) =>
        new Promise<number>((resolve) => {
          let enteredAt: number | undefined
          let count = 0
          // Replay DOM changes through 60ms from D's insertion. A late timer or
          // animation frame would read the DOM after the exit had already finished.
          const observer = new MutationObserver(() => {
            if (!document.querySelector('[data-tab="Tab D"]')) return
            const now = performance.now()
            enteredAt ??= now
            if (now - enteredAt <= 60) {
              count = document.querySelectorAll('[data-testid="slide-content"]').length
            }
            if (!slide.isConnected) {
              observer.disconnect()
              resolve(count)
            }
          })
          observer.observe(document.body, { childList: true, subtree: true })
        })
    ),
    page.waitForFunction((slide) => {
      if (!slide.isConnected || !document.querySelector('[data-tab="Tab D"]'))
        return false
      const opacity = Number(getComputedStyle(slide).opacity)
      return opacity > 0 && opacity < 1
    }, outgoing),
    page.getByTestId('tab-tab-d').hover(),
  ])
  expect(countAt60).toBe(2)
  await expect(content).toHaveCount(1)
  await expect(content).toHaveAttribute('data-tab', 'Tab D')
})
