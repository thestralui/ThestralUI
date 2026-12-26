import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

/**
 * TOOLTIP POSITION JUMP TEST
 *
 * Bug: When using animatePosition with a scoped tooltip,
 * rapidly moving between triggers causes the tooltip to JUMP to wrong position
 * (often near origin/top-left) before animating back.
 *
 * Key: Must actually MOVE the mouse across, not just call hover() which teleports.
 */

// The positioner can transform an ancestor or use independent CSS translate.
// Read the painted content rect so all drivers supply actual viewport coordinates.
async function trackTooltip(page: Page) {
  const tracker = await page.evaluateHandle(() => {
    const positions: Array<{ x: number; y: number; time: number }> = []
    let frame: number
    function track(time: number) {
      const tooltip = document.querySelector('[data-testid="tooltip-jump-content"]')
      if (tooltip) {
        const { x, y } = tooltip.getBoundingClientRect()
        positions.push({ x, y, time })
      }
      frame = requestAnimationFrame(track)
    }
    frame = requestAnimationFrame(track)
    return () => {
      cancelAnimationFrame(frame)
      return positions
    }
  })
  return async () => {
    const positions = await tracker.evaluate((stop) => stop())
    await tracker.dispose()
    expect(positions.length, 'Sampled tooltip frames').toBeGreaterThan(1)
    return positions
  }
}

test.describe('Tooltip Position Jump', () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page, { name: 'TooltipPositionJumpCase', type: 'useCase' })
    await page.waitForTimeout(500)
  })

  test('scoped tooltip should not jump when moving quickly between triggers', async ({
    page,
  }) => {
    // get button positions
    const rightBtn = page.locator('[data-testid="tooltip-trigger-right"]')
    const middleBtn = page.locator('[data-testid="tooltip-trigger-middle"]')
    const leftBtn = page.locator('[data-testid="tooltip-trigger-left"]')

    const rightBox = await rightBtn.boundingBox()
    const middleBox = await middleBtn.boundingBox()
    const leftBox = await leftBtn.boundingBox()

    if (!rightBox || !middleBox || !leftBox) {
      throw new Error('Could not find button positions')
    }

    const stopTracking = await trackTooltip(page)

    // step 1: hover on rightmost button (RIGHT) and wait for tooltip to fully appear
    const rightCenter = {
      x: rightBox.x + rightBox.width / 2,
      y: rightBox.y + rightBox.height / 2,
    }
    await page.mouse.move(rightCenter.x, rightCenter.y)
    await page.waitForTimeout(800)

    // step 2: move mouse QUICKLY across to leftmost button (LEFT)
    // must actually traverse the path, not teleport
    const leftCenter = {
      x: leftBox.x + leftBox.width / 2,
      y: leftBox.y + leftBox.height / 2,
    }

    // do fast sweep: RIGHT -> LEFT in ~100ms total
    const steps = 10
    const totalTime = 100
    const stepDelay = totalTime / steps

    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const x = rightCenter.x + (leftCenter.x - rightCenter.x) * t
      const y = rightCenter.y + (leftCenter.y - rightCenter.y) * t
      await page.mouse.move(x, y)
      await page.waitForTimeout(stepDelay)
    }

    await page.waitForTimeout(300)

    // analyze for jumps
    const positions = await stopTracking()
    const jumps: any[] = []

    for (let i = 1; i < positions.length; i++) {
      const prev = positions[i - 1]
      const curr = positions[i]
      const dx = Math.abs(curr.x - prev.x)
      const dy = Math.abs(curr.y - prev.y)
      const delta = Math.sqrt(dx * dx + dy * dy)
      const timeDelta = curr.time - prev.time

      // jump: large delta in short time, going toward origin
      if (timeDelta < 50 && delta > 100) {
        const jumpingLeft = curr.x < prev.x - 100
        const jumpingUp = curr.y < prev.y - 50
        const jumpToNearOrigin = curr.x < 200 && curr.y < 200 && prev.x > 300

        if (jumpingLeft || jumpingUp || jumpToNearOrigin) {
          jumps.push({ from: prev, to: curr, delta: Math.round(delta) })
        }
      }
    }

    console.log(`Collected ${positions.length} positions, found ${jumps.length} jumps`)
    if (jumps.length > 0) {
      console.log('Jumps:', JSON.stringify(jumps, null, 2))
    }

    expect(jumps.length, `Detected ${jumps.length} position jumps!`).toBe(0)
  })

  test('rapid back-and-forth should not cause jumps', async ({ page }) => {
    const rightBtn = page.locator('[data-testid="tooltip-trigger-right"]')
    const leftBtn = page.locator('[data-testid="tooltip-trigger-left"]')

    const rightBox = await rightBtn.boundingBox()
    const leftBox = await leftBtn.boundingBox()

    if (!rightBox || !leftBox) {
      throw new Error('Could not find button positions')
    }

    const stopTracking = await trackTooltip(page)

    const rightCenter = {
      x: rightBox.x + rightBox.width / 2,
      y: rightBox.y + rightBox.height / 2,
    }
    const leftCenter = {
      x: leftBox.x + leftBox.width / 2,
      y: leftBox.y + leftBox.height / 2,
    }

    // hover RIGHT first
    await page.mouse.move(rightCenter.x, rightCenter.y)
    await page.waitForTimeout(600)

    // do 3 rapid back-and-forth sweeps
    for (let sweep = 0; sweep < 3; sweep++) {
      for (let i = 0; i <= 8; i++) {
        const t = i / 8
        await page.mouse.move(
          rightCenter.x + (leftCenter.x - rightCenter.x) * t,
          rightCenter.y + (leftCenter.y - rightCenter.y) * t
        )
        await page.waitForTimeout(10)
      }
      for (let i = 0; i <= 8; i++) {
        const t = i / 8
        await page.mouse.move(
          leftCenter.x + (rightCenter.x - leftCenter.x) * t,
          leftCenter.y + (rightCenter.y - leftCenter.y) * t
        )
        await page.waitForTimeout(10)
      }
    }

    await page.waitForTimeout(300)

    const positions = await stopTracking()
    const jumps: any[] = []

    for (let i = 1; i < positions.length; i++) {
      const prev = positions[i - 1]
      const curr = positions[i]
      const delta = Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2)
      const timeDelta = curr.time - prev.time

      if (timeDelta < 50 && delta > 100) {
        const jumpingTowardOrigin = curr.x < prev.x - 50 && curr.x < 200
        if (jumpingTowardOrigin) {
          jumps.push({ from: prev, to: curr, delta: Math.round(delta) })
        }
      }
    }

    console.log(`Found ${jumps.length} jumps in back-and-forth test`)
    expect(jumps.length).toBe(0)
  })
})
