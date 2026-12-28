import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const graph = () =>
  JSON.parse(
    readFileSync(
      path.join(root, '.thestralui/zero/vite-dist-animated-number.graph.json'),
      'utf8'
    )
  )

async function openFixture(page: Page) {
  await page.goto('/.thestralui/rules/animated-number.html')
  await page.waitForSelector('[data-testid="animated-box"]')
}

test('the zero graph keeps only the animated-number leaf', async ({ page }) => {
  await openFixture(page)
  const receipt = graph()
  expect(receipt.forbidden).toEqual([])
  expect(receipt.thestraluiModules).toHaveLength(1)
  expect(receipt.thestraluiModules[0]).toContain('animated-number')
  // the public barrel would bring config-bound driver resolution with it
  expect(receipt.thestraluiModules[0]).not.toContain('/thestralui/dist')
})

test('the leaf animates the value and runs its completion callback', async ({ page }) => {
  await openFixture(page)
  const box = page.locator('[data-testid="animated-box"]')
  await expect(box).toHaveAttribute('style', /translateX/)
  await expect
    .poll(async () => page.title(), { timeout: 5000 })
    .toBe('animated-number settled')
  const settled = await box.evaluate((node) => (node as HTMLElement).style.transform)
  expect(settled).toBe('translateX(120px)')
})

test('the linked multi-value style renders both a hosted and a subscribed value', async ({
  page,
}) => {
  await openFixture(page)
  const pair = page.locator('[data-testid="animated-pair"]')
  await expect
    .poll(async () => page.title(), { timeout: 5000 })
    .toBe('animated-number settled')
  // scale is hosted by this hook so it renders its target; offset is hosted by
  // the single-value hook above, so this one only sees it through a listener
  await expect
    .poll(async () => pair.evaluate((node) => (node as HTMLElement).style.transform), {
      timeout: 2000,
    })
    .toBe('translateX(120px) scale(2)')
})

test('the reaction hook is notified while the value is in flight', async ({ page }) => {
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(60_000)
  await openFixture(page)
  // Deliver animation frames on each side of the fixture's 60 ms duration.
  await page.clock.runFor(32)
  const inFlight = Number(await page.getByTestId('reaction-value').textContent())
  expect(inFlight).toBeGreaterThan(0)
  expect(inFlight).toBeLessThan(120)
  await page.clock.runFor(64)
  await expect
    .poll(async () => page.title(), { timeout: 5000 })
    .toBe('animated-number settled')
  const count = await page
    .locator('[data-testid="reaction-count"]')
    .evaluate((node) => Number(node.textContent))
  // more than one notification is what separates a live reaction from a single
  // settle callback
  expect(count).toBeGreaterThan(1)
  const value = await page
    .locator('[data-testid="reaction-value"]')
    .evaluate((node) => Number(node.textContent))
  expect(value).toBe(120)
})
