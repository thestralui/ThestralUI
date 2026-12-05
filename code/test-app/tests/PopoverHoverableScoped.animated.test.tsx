import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'
import { measurePaintedHorizontalMove } from './utils'

/**
 * Scoped multi-trigger popover with animatePosition:
 * when switching between triggers, the popover content should smoothly
 * animate its position — NOT snap instantly.
 */
test.describe('Popover hoverable scoped position animation', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    const driver = (testInfo.project?.metadata as any)?.animationDriver
    // animatePosition works via CSS transitions — only test on css/motion drivers
    if (driver !== 'css' && driver !== 'motion') {
      test.skip()
      return
    }

    await setupPage(page, {
      name: 'PopoverHoverableScopedCase',
      type: 'useCase',
      searchParams: { animationDriver: driver },
    })
    await page.waitForLoadState('networkidle')
  })

  test('position smoothly animates when switching between triggers', async ({ page }) => {
    const aboutTrigger = page.locator('#nav-trigger-about')
    const contactTrigger = page.locator('#nav-trigger-contact')
    const content = page.locator('#nav-content')

    // hover about to open popover
    await aboutTrigger.hover()
    await page.waitForTimeout(450)
    await expect(content).toBeVisible({ timeout: 3000 })

    // wait for enter animation to settle
    await page.waitForTimeout(600)

    const { posA, posB, positions, xDiff, intermediatePositions } =
      await measurePaintedHorizontalMove(content, async () => {
        await contactTrigger.hover()
        await page.waitForTimeout(700)
      })

    expect(xDiff).toBeGreaterThan(20)
    expect(
      intermediatePositions.length,
      `Position should animate smoothly between triggers. ` +
        `posA.x=${posA.x.toFixed(1)}, posB.x=${posB.x.toFixed(1)}, ` +
        `found ${intermediatePositions.length} intermediate frames out of ${positions.length} total`
    ).toBeGreaterThan(2)
  })
})
