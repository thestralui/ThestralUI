import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const graph = () =>
  JSON.parse(
    readFileSync(
      path.join(root, '.thestralui/zero/vite-dist-transition.graph.json'),
      'utf8'
    )
  )

async function sampleWidthTransition(page: Page, box: Locator) {
  const sample = await box.evaluateHandle((node) => {
    const result = {
      target: node,
      transition: null as Animation | null,
      midpoint: Number.NaN,
    }
    node.addEventListener('transitionrun', () => {
      const transition = node
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSTransition && animation.transitionProperty === 'width'
        )
      if (!transition || result.transition) return
      result.transition = transition
      // Read the emitted spring at 120 ms and restore its live timeline in the same task.
      const liveTime = transition.currentTime
      transition.currentTime = 120
      result.midpoint = Number.parseFloat(getComputedStyle(node).width)
      transition.currentTime = liveTime
    })
    return result
  })

  await page.click('[data-testid="transition-toggle"]')
  await expect
    .poll(
      () =>
        sample.evaluate(({ transition, target }) => [
          transition?.playState,
          getComputedStyle(target).width,
        ]),
      { timeout: 2000 }
    )
    .toEqual(['finished', '200px'])
  return sample.evaluate(({ midpoint }) => midpoint)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/.thestralui/rules/transition.html')
  await page.waitForSelector('[data-testid="transition-box"]')
})

test('the static transition graph has no animation runtime at all', () => {
  const receipt = graph()
  expect(receipt.forbidden).toEqual([])
  // not even the animated-number leaf: a static transition is CSS only
  expect(receipt.thestraluiModules).toEqual([])
})

test('a configured transition preset resolves to CSS and interpolates', async ({
  page,
}) => {
  const box = page.locator('[data-testid="transition-box"]')
  // `medium` is a config preset, a spring, so this settle time only exists if
  // the compiler resolved it against the config rather than copying a string
  expect(await box.evaluate((node) => getComputedStyle(node).transitionDuration)).toBe(
    '0.334s'
  )
  expect(await box.evaluate((node) => getComputedStyle(node).width)).toBe('50px')

  const midFlight = await sampleWidthTransition(page, box)
  expect(midFlight).toBeGreaterThan(50)
  expect(midFlight).toBeLessThan(200)

  await expect
    .poll(async () => box.evaluate((node) => getComputedStyle(node).width), {
      timeout: 2000,
    })
    .toBe('200px')
})

// The lowering decision reads the styled definition's defaults as well as the
// call site. A definition-only preset used to flatten with the prop dropped, so
// the element rendered with no transition and the build stayed green. Each box
// carries a different preset, so the duration the browser reports names which
// of the three places was lowered; the plain box above is the control, and a
// run where it reads no transition is a broken fixture rather than a finding.
test('a preset lowers from every place it can be written', async ({ page }) => {
  const duration = (testId: string) =>
    page
      .locator(`[data-testid="${testId}"]`)
      .evaluate((node) => getComputedStyle(node).transitionDuration)

  expect(await duration('transition-box')).toBe('0.334s')
  expect(await duration('definition-box')).toBe('0.889s')
  expect(await duration('call-site-box')).toBe('0.282s')

  const definition = page.locator('[data-testid="definition-box"]')
  const midFlight = await sampleWidthTransition(page, definition)
  expect(midFlight).toBeGreaterThan(50)
  expect(midFlight).toBeLessThan(200)

  await expect
    .poll(async () => definition.evaluate((node) => getComputedStyle(node).width), {
      timeout: 2000,
    })
    .toBe('200px')
})
